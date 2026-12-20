using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace InfoPanel.Algorand;

internal sealed class PriceHistory : IDisposable
{
	private struct Tick
	{
		public long Minute;

		public long Scaled;
	}

	private sealed class MinuteOrder : IComparer<Tick>
	{
		public int Compare(Tick x, Tick y)
		{
			return x.Minute.CompareTo(y.Minute);
		}
	}

	private const long Scale = 100000000L;

	private const int DetailMinutes = 44640;

	private const int KeepMinutes = 532800;

	private readonly object _gate = new object();

	private readonly object _fileGate = new object();

	private readonly List<Tick> _ticks = new List<Tick>();

	private readonly string _path;

	private readonly HttpClient _http = new HttpClient
	{
		Timeout = TimeSpan.FromSeconds(20.0)
	};

	private readonly MinuteOrder _order = new MinuteOrder();

	public PriceHistory()
	{
		_http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("InfoPanel-Algorand", "1.2"));
		_path = Path.Combine(PluginFiles.Folder(), "algorand-node.prices.bin");
		Load();
	}

	public async Task EnsureHistoryAsync(CancellationToken cancellationToken)
	{
		bool flag = !Covers(TimeSpan.FromDays(360.0));
		bool needMonth = !Covers(TimeSpan.FromDays(29.0));
		if (!flag && !needMonth)
		{
			return;
		}
		List<Tick> fetched = new List<Tick>(1600);
		if (flag)
		{
			await ReadKrakenAsync(fetched, 1440, cancellationToken);
		}
		if (needMonth)
		{
			await ReadKrakenAsync(fetched, 60, cancellationToken);
			await ReadCoinbaseAsync(fetched, cancellationToken);
		}
		if (fetched.Count == 0)
		{
			return;
		}
		lock (_gate)
		{
			foreach (Tick item in fetched)
			{
				Upsert(item.Minute, item.Scaled);
			}
			Prune();
		}
		Save();
	}

	public void Add(DateTimeOffset when, decimal price)
	{
		if (price <= 0m)
		{
			return;
		}
		long minute = when.ToUnixTimeSeconds() / 60;
		long scaled = (long)Math.Round(price * 100000000m, MidpointRounding.AwayFromZero);
		lock (_gate)
		{
			Upsert(minute, scaled);
			Prune();
		}
	}

	public decimal? Change(TimeSpan window)
	{
		long num = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 60;
		long num2 = num - (long)window.TotalMinutes;
		lock (_gate)
		{
			int num3 = Floor(num);
			int num4 = Floor(num2);
			if (num3 < 0 || num4 < 0)
			{
				return null;
			}
			long num5 = num2 - _ticks[num4].Minute;
			long num6 = Math.Max(15L, (long)window.TotalMinutes / 10);
			if (num5 > num6)
			{
				return null;
			}
			decimal num7 = (decimal)_ticks[num4].Scaled / 100000000m;
			decimal num8 = (decimal)_ticks[num3].Scaled / 100000000m;
			if (num7 <= 0m)
			{
				return null;
			}
			return (num8 - num7) / num7 * 100m;
		}
	}

	public decimal? PriceAt(DateTimeOffset when)
	{
		long num = when.ToUnixTimeSeconds() / 60;
		lock (_gate)
		{
			int num2 = Floor(num);
			if (num2 < 0)
			{
				return null;
			}
			if (num - _ticks[num2].Minute > 180)
			{
				return null;
			}
			return (decimal)_ticks[num2].Scaled / 100000000m;
		}
	}

	public (long Unix, decimal Price)[] Window(TimeSpan window, int bucketMinutes)
	{
		long num = (DateTimeOffset.UtcNow.ToUnixTimeSeconds() - (long)window.TotalSeconds) / 60;
		lock (_gate)
		{
			List<Tick> list = new List<Tick>();
			foreach (Tick tick in _ticks)
			{
				if (tick.Minute >= num)
				{
					list.Add(tick);
				}
			}
			if (list.Count == 0)
			{
				return Array.Empty<(long, decimal)>();
			}
			if (bucketMinutes <= 1)
			{
				return ToPoints(list);
			}
			List<Tick> list2 = new List<Tick>();
			long num2 = long.MinValue;
			Tick item = default(Tick);
			foreach (Tick item2 in list)
			{
				long num3 = item2.Minute / bucketMinutes;
				if (num3 != num2)
				{
					if (num2 != long.MinValue)
					{
						list2.Add(item);
					}
					num2 = num3;
				}
				item = item2;
			}
			list2.Add(item);
			return ToPoints(list2);
		}
	}

	public void Save()
	{
		Tick[] array;
		lock (_gate)
		{
			array = _ticks.ToArray();
		}
		lock (_fileGate)
		{
			string text = _path + ".tmp";
			using (FileStream output = new FileStream(text, FileMode.Create, FileAccess.Write, FileShare.None))
			{
				using BinaryWriter binaryWriter = new BinaryWriter(output);
				binaryWriter.Write(1347568433);
				binaryWriter.Write(1);
				binaryWriter.Write(array.Length);
				Tick[] array2 = array;
				for (int i = 0; i < array2.Length; i++)
				{
					Tick tick = array2[i];
					binaryWriter.Write(tick.Minute);
					binaryWriter.Write(tick.Scaled);
				}
			}
			File.Move(text, _path, overwrite: true);
		}
	}

	public void Dispose()
	{
		_http.Dispose();
	}

	private bool Covers(TimeSpan span)
	{
		long num = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 60 - (long)span.TotalMinutes;
		lock (_gate)
		{
			if (_ticks.Count == 0)
			{
				return false;
			}
			return _ticks[0].Minute <= num;
		}
	}

	private async Task ReadKrakenAsync(List<Tick> into, int intervalMinutes, CancellationToken cancellationToken)
	{
		try
		{
			using JsonDocument jsonDocument = await GetAsync($"https://api.kraken.com/0/public/OHLC?pair=ALGOUSD&interval={intervalMinutes}", cancellationToken);
			if (jsonDocument == null || !jsonDocument.RootElement.TryGetProperty("result", out var value))
			{
				return;
			}
			foreach (JsonProperty item in value.EnumerateObject())
			{
				if (item.Value.ValueKind != JsonValueKind.Array)
				{
					continue;
				}
				foreach (JsonElement item2 in item.Value.EnumerateArray())
				{
					if (item2.GetArrayLength() >= 5 && TryUnix(item2[0], out var unix) && TryDecimal(item2[4], out var value2) && !(value2 <= 0m))
					{
						into.Add(new Tick
						{
							Minute = unix / 60,
							Scaled = ScaleOf(value2)
						});
					}
				}
			}
		}
		catch
		{
		}
	}

	private async Task ReadCoinbaseAsync(List<Tick> into, CancellationToken cancellationToken)
	{
		try
		{
			using JsonDocument jsonDocument = await GetAsync("https://api.exchange.coinbase.com/products/ALGO-USD/candles?granularity=300", cancellationToken);
			if (jsonDocument == null || jsonDocument.RootElement.ValueKind != JsonValueKind.Array)
			{
				return;
			}
			foreach (JsonElement item in jsonDocument.RootElement.EnumerateArray())
			{
				if (item.GetArrayLength() >= 5 && TryUnix(item[0], out var unix) && TryDecimal(item[4], out var value) && !(value <= 0m))
				{
					into.Add(new Tick
					{
						Minute = unix / 60,
						Scaled = ScaleOf(value)
					});
				}
			}
		}
		catch
		{
		}
	}

	private async Task<JsonDocument?> GetAsync(string url, CancellationToken cancellationToken)
	{
		using HttpResponseMessage response = await _http.GetAsync(url, cancellationToken);
		if (!response.IsSuccessStatusCode)
		{
			return null;
		}
		Stream stream = await response.Content.ReadAsStreamAsync(cancellationToken);
		JsonDocument result;
		try
		{
			result = await JsonDocument.ParseAsync(stream, default(JsonDocumentOptions), cancellationToken);
		}
		finally
		{
			if (stream != null)
			{
				await stream.DisposeAsync();
			}
		}
		return result;
	}

	private void Upsert(long minute, long scaled)
	{
		int num = _ticks.BinarySearch(new Tick
		{
			Minute = minute
		}, _order);
		if (num >= 0)
		{
			_ticks[num] = new Tick
			{
				Minute = minute,
				Scaled = scaled
			};
		}
		else
		{
			_ticks.Insert(~num, new Tick
			{
				Minute = minute,
				Scaled = scaled
			});
		}
	}

	private void Prune()
	{
		long num = DateTimeOffset.UtcNow.ToUnixTimeSeconds() / 60;
		long num2 = num - 532800;
		int i;
		for (i = 0; i < _ticks.Count && _ticks[i].Minute < num2; i++)
		{
		}
		if (i > 0)
		{
			_ticks.RemoveRange(0, i);
		}
		long num3 = num - 44640;
		int j;
		for (j = 0; j < _ticks.Count && _ticks[j].Minute < num3; j++)
		{
		}
		if (j <= 1)
		{
			return;
		}
		List<Tick> list = new List<Tick>();
		Tick item = _ticks[0];
		long num4 = item.Minute / 1440;
		for (int k = 1; k < j; k++)
		{
			long num5 = _ticks[k].Minute / 1440;
			if (num5 != num4)
			{
				list.Add(item);
				num4 = num5;
			}
			item = _ticks[k];
		}
		list.Add(item);
		if (list.Count != j)
		{
			_ticks.RemoveRange(0, j);
			_ticks.InsertRange(0, list);
		}
	}

	private int Floor(long minute)
	{
		int num = _ticks.BinarySearch(new Tick
		{
			Minute = minute
		}, _order);
		if (num >= 0)
		{
			return num;
		}
		num = ~num - 1;
		if (num < 0)
		{
			return -1;
		}
		return num;
	}

	private void Load()
	{
		if (!File.Exists(_path))
		{
			return;
		}
		try
		{
			using FileStream input = new FileStream(_path, FileMode.Open, FileAccess.Read, FileShare.Read);
			using BinaryReader binaryReader = new BinaryReader(input);
			if (binaryReader.ReadInt32() != 1347568433 || binaryReader.ReadInt32() != 1)
			{
				return;
			}
			int num = binaryReader.ReadInt32();
			if (num < 0 || num > 100000)
			{
				return;
			}
			List<Tick> list = new List<Tick>(num);
			for (int i = 0; i < num; i++)
			{
				list.Add(new Tick
				{
					Minute = binaryReader.ReadInt64(),
					Scaled = binaryReader.ReadInt64()
				});
			}
			list.Sort(_order);
			lock (_gate)
			{
				_ticks.Clear();
				_ticks.AddRange(list);
				Prune();
			}
		}
		catch
		{
			lock (_gate)
			{
				_ticks.Clear();
			}
		}
	}

	private static (long Unix, decimal Price)[] ToPoints(List<Tick> ticks)
	{
		(long, decimal)[] array = new(long, decimal)[ticks.Count];
		for (int i = 0; i < ticks.Count; i++)
		{
			array[i] = (ticks[i].Minute * 60, (decimal)ticks[i].Scaled / 100000000m);
		}
		return array;
	}

	private static long ScaleOf(decimal price)
	{
		return (long)Math.Round(price * 100000000m, MidpointRounding.AwayFromZero);
	}

	private static bool TryUnix(JsonElement element, out long unix)
	{
		unix = 0L;
		if (element.ValueKind == JsonValueKind.Number)
		{
			return element.TryGetInt64(out unix);
		}
		if (element.ValueKind == JsonValueKind.String)
		{
			return long.TryParse(element.GetString(), NumberStyles.None, CultureInfo.InvariantCulture, out unix);
		}
		return false;
	}

	private static bool TryDecimal(JsonElement element, out decimal value)
	{
		value = default(decimal);
		if (element.ValueKind == JsonValueKind.Number)
		{
			return element.TryGetDecimal(out value);
		}
		if (element.ValueKind == JsonValueKind.String)
		{
			return decimal.TryParse(element.GetString(), NumberStyles.Number, CultureInfo.InvariantCulture, out value);
		}
		return false;
	}
}
