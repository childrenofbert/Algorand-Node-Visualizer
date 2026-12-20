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

internal sealed class ProposalLookup : IDisposable
{
	private static readonly string[] Hosts = new string[2] { "https://mainnet-idx.algonode.cloud", "https://mainnet-idx.algonode.network" };

	private readonly HttpClient _http = new HttpClient
	{
		Timeout = TimeSpan.FromSeconds(30.0)
	};

	public ProposalLookup()
	{
		_http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("InfoPanel-Algorand", "1.8"));
	}

	public async Task<List<FoundBlock>?> SinceAsync(string address, DateTimeOffset after, CancellationToken cancellationToken)
	{
		if (string.IsNullOrWhiteSpace(address))
		{
			return null;
		}
		string[] hosts = Hosts;
		foreach (string host in hosts)
		{
			List<FoundBlock> found = new List<FoundBlock>();
			if (await ReadHostAsync(host, address, after, found, cancellationToken))
			{
				return found;
			}
		}
		return null;
	}

	private async Task<bool> ReadHostAsync(string host, string address, DateTimeOffset after, List<FoundBlock> found, CancellationToken cancellationToken)
	{
		string when = after.ToUniversalTime().ToString("yyyy-MM-dd'T'HH:mm:ss'Z'", CultureInfo.InvariantCulture);
		string next = null;
		long newest = 0L;
		for (int page = 0; page < 40; page++)
		{
			string text = host + "/v2/block-headers?proposers=" + Uri.EscapeDataString(address) + "&after-time=" + Uri.EscapeDataString(when) + "&limit=500";
			if (!string.IsNullOrEmpty(next))
			{
				text = text + "&next=" + Uri.EscapeDataString(next);
			}
			JsonDocument doc;
			try
			{
				using HttpResponseMessage response = await _http.SendAsync(new HttpRequestMessage(HttpMethod.Get, text), cancellationToken);
				if (!response.IsSuccessStatusCode)
				{
					return false;
				}
				Stream stream = await response.Content.ReadAsStreamAsync(cancellationToken);
				try
				{
					doc = await JsonDocument.ParseAsync(stream, default(JsonDocumentOptions), cancellationToken);
				}
				finally
				{
					if (stream != null)
					{
						await stream.DisposeAsync();
					}
				}
			}
			catch (OperationCanceledException)
			{
				throw;
			}
			catch
			{
				return false;
			}
			using (doc)
			{
				if (!doc.RootElement.TryGetProperty("blocks", out var value) || value.ValueKind != JsonValueKind.Array)
				{
					return false;
				}
				int num = 0;
				long num2 = newest;
				foreach (JsonElement item in value.EnumerateArray())
				{
					num++;
					long num3 = ReadLong(item, "round");
					long num4 = ReadLong(item, "timestamp");
					if (num3 > 0 && num4 > 0 && (!item.TryGetProperty("proposer", out var value2) || value2.ValueKind != JsonValueKind.String || string.Equals(value2.GetString(), address, StringComparison.Ordinal)))
					{
						long payoutMicro = ReadLong(item, "proposer-payout");
						found.Add(new FoundBlock(num3, num4, payoutMicro));
						if (num3 > num2)
						{
							num2 = num3;
						}
					}
				}
				if (num == 0 || num2 <= newest)
				{
					return true;
				}
				newest = num2;
				if (!doc.RootElement.TryGetProperty("next-token", out var value3) || value3.ValueKind != JsonValueKind.String)
				{
					return true;
				}
				string @string = value3.GetString();
				if (string.IsNullOrEmpty(@string) || @string == next)
				{
					return true;
				}
				next = @string;
			}
			await Task.Delay(200, cancellationToken);
			doc = null;
		}
		return true;
	}

	private static long ReadLong(JsonElement item, string name)
	{
		if (!item.TryGetProperty(name, out var value) || !value.TryGetInt64(out var value2))
		{
			return 0L;
		}
		return value2;
	}

	public void Dispose()
	{
		_http.Dispose();
	}
}
