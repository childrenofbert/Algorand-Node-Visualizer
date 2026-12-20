using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

namespace InfoPanel.Algorand;

internal sealed class NodeClient : IDisposable
{
	private readonly HttpClient _http = new HttpClient
	{
		Timeout = TimeSpan.FromSeconds(2.0)
	};

	private readonly HttpClient _slow = new HttpClient
	{
		Timeout = TimeSpan.FromSeconds(12.0)
	};

	public NodeClient()
	{
		_http.DefaultRequestHeaders.UserAgent.Add(new ProductInfoHeaderValue("InfoPanel-Algorand", "1.0"));
	}

	public static string FindDataDirectory(string? overridePath)
	{
		if (!string.IsNullOrWhiteSpace(overridePath))
		{
			string fullPath = Path.GetFullPath(overridePath.Trim());
			if (Directory.Exists(fullPath))
			{
				return fullPath;
			}
		}
		if (OperatingSystem.IsWindows())
		{
			return WindowsDataDirectory();
		}
		return LinuxDataDirectory();
	}

	private static string WindowsDataDirectory()
	{
		string environmentVariable = Environment.GetEnvironmentVariable("FUNC_DATA_DIR");
		return Path.Combine(FollowPointer((environmentVariable != null && environmentVariable.Length > 0) ? environmentVariable : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "func")), "algorand");
	}

	private static string LinuxDataDirectory()
	{
		string text = DataDirectoryFromAlgod();
		if (!string.IsNullOrWhiteSpace(text))
		{
			return text;
		}
		string environmentVariable = Environment.GetEnvironmentVariable("ALGORAND_DATA");
		if (!string.IsNullOrWhiteSpace(environmentVariable) && LooksLikeData(environmentVariable))
		{
			return environmentVariable;
		}
		string environmentVariable2 = Environment.GetEnvironmentVariable("FUNC_DATA_DIR");
		string text2 = ((environmentVariable2 != null && environmentVariable2.Length > 0) ? environmentVariable2 : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "func"));
		string text3 = ResolveNodeFolder(text2);
		if (LooksLikeData(text3))
		{
			return text3;
		}
		if (LooksLikeData(Path.Combine(text2, "algorand")))
		{
			return Path.Combine(text2, "algorand");
		}
		string folderPath = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
		string[] array = new string[8]
		{
			"/usr/share/func",
			Path.Combine(folderPath, ".algorand"),
			Path.Combine(folderPath, "node", "data"),
			Path.Combine(folderPath, "algorand", "data"),
			Path.Combine(folderPath, ".func"),
			Path.Combine(folderPath, ".local", "share", "func"),
			"/var/lib/algorand",
			"/var/lib/func"
		};
		foreach (string text4 in array)
		{
			string text5 = ResolveNodeFolder(text4);
			if (LooksLikeData(text5))
			{
				return text5;
			}
			if (LooksLikeData(text4))
			{
				return text4;
			}
		}
		return text3;
	}

	private static string? DataDirectoryFromAlgod()
	{
		string text = null;
		try
		{
			foreach (string item in Directory.EnumerateDirectories("/proc"))
			{
				if (!int.TryParse(Path.GetFileName(item), out var _))
				{
					continue;
				}
				string text2;
				try
				{
					text2 = File.ReadAllText(Path.Combine(item, "comm")).Trim();
				}
				catch
				{
					continue;
				}
				if ((!(text2 == "algod") && !(text2 == "algod.exe")) || 1 == 0)
				{
					continue;
				}
				string text3 = DataArgument(item);
				if (!string.IsNullOrWhiteSpace(text3))
				{
					if (text3.Contains("algorand", StringComparison.OrdinalIgnoreCase))
					{
						return text3;
					}
					if (text == null)
					{
						text = text3;
					}
				}
			}
			return text;
		}
		catch
		{
			return text;
		}
	}

	private static string? DataArgument(string procDir)
	{
		byte[] bytes;
		try
		{
			bytes = File.ReadAllBytes(Path.Combine(procDir, "cmdline"));
		}
		catch
		{
			return null;
		}
		string[] array = Encoding.UTF8.GetString(bytes).Split('\0', StringSplitOptions.RemoveEmptyEntries);
		int num = 0;
		while (num < array.Length)
		{
			string text = array[num];
			string text2;
			if ((text == "-d" || text == "--datadir") ? true : false)
			{
				if (num + 1 >= array.Length)
				{
					return null;
				}
				text2 = array[num + 1];
			}
			else
			{
				if (!array[num].StartsWith("-d=", StringComparison.Ordinal) && !array[num].StartsWith("--datadir=", StringComparison.Ordinal))
				{
					num++;
					continue;
				}
				text2 = array[num].Split('=', 2)[1];
			}
			if (!Path.IsPathRooted(text2))
			{
				try
				{
					text2 = Path.GetFullPath(text2, Path.Combine(procDir, "cwd"));
				}
				catch
				{
					return null;
				}
			}
			return text2;
		}
		return null;
	}

	public static bool TokenBlocked(string dataDirectory)
	{
		bool flag = false;
		string[] array = new string[2] { "algod.admin.token", "algod.token" };
		foreach (string path in array)
		{
			string path2 = Path.Combine(dataDirectory, path);
			try
			{
				if (!File.Exists(path2))
				{
					continue;
				}
				flag = true;
				using (new FileStream(path2, FileMode.Open, FileAccess.Read, FileShare.ReadWrite))
				{
					return false;
				}
			}
			catch (UnauthorizedAccessException)
			{
				return true;
			}
			catch (IOException)
			{
				return true;
			}
			catch
			{
				return true;
			}
		}
		try
		{
			return !flag && !Directory.Exists(dataDirectory);
		}
		catch
		{
			return true;
		}
	}

	private static string ResolveNodeFolder(string root)
	{
		string text = FollowPointer(root);
		string text2 = Path.Combine(text, "algorand");
		if (LooksLikeData(text2))
		{
			return text2;
		}
		if (LooksLikeData(text))
		{
			return text;
		}
		return text2;
	}

	private static string FollowPointer(string root)
	{
		string path = Path.Combine(root, "algorand.data");
		if (!File.Exists(path))
		{
			return root;
		}
		string text = File.ReadAllText(path).Trim();
		if (text.Length <= 0)
		{
			return root;
		}
		return text;
	}

	private static bool LooksLikeData(string dir)
	{
		if (Directory.Exists(dir))
		{
			if (!File.Exists(Path.Combine(dir, "algod.admin.token")) && !File.Exists(Path.Combine(dir, "algod.token")))
			{
				return File.Exists(Path.Combine(dir, "algod.net"));
			}
			return true;
		}
		return false;
	}

	public static bool ServiceIsRunning()
	{
		if (OperatingSystem.IsLinux())
		{
			return LinuxNodeIsRunning();
		}
		try
		{
			using Process process = Process.Start(new ProcessStartInfo
			{
				FileName = "sc.exe",
				RedirectStandardOutput = true,
				RedirectStandardError = true,
				UseShellExecute = false,
				CreateNoWindow = true,
				ArgumentList = { "query", "Algorand Node" }
			});
			if (process == null)
			{
				return false;
			}
			string text = process.StandardOutput.ReadToEnd();
			process.WaitForExit(2000);
			return text.Contains("RUNNING", StringComparison.Ordinal);
		}
		catch
		{
			return false;
		}
	}

	private static bool LinuxNodeIsRunning()
	{
		bool flag;
		try
		{
			foreach (string item in Directory.EnumerateDirectories("/proc"))
			{
				if (!int.TryParse(Path.GetFileName(item), out var _))
				{
					continue;
				}
				string text = File.ReadAllText(Path.Combine(item, "comm")).Trim();
				flag = ((text == "algod" || text == "algod.exe") ? true : false);
				if (!flag)
				{
					continue;
				}
				flag = true;
				goto IL_0087;
			}
		}
		catch
		{
			flag = false;
			goto IL_0087;
		}
		return false;
		IL_0087:
		return flag;
	}

	public async Task<NodeSnapshot?> ReadAsync(string dataDirectory, CancellationToken cancellationToken)
	{
		if (!Directory.Exists(dataDirectory))
		{
			return null;
		}
		string token = ReadToken(dataDirectory);
		int port = ReadPort(dataDirectory);
		if (string.IsNullOrEmpty(token) || port <= 0)
		{
			return null;
		}
		string root = $"http://127.0.0.1:{port}";
		bool health = await GetOkAsync(root + "/health", token, cancellationToken);
		bool flag = health;
		if (flag)
		{
			flag = await GetOkAsync(root + "/ready", token, cancellationToken);
		}
		bool ready = flag;
		using JsonDocument status = await GetJsonAsync(root + "/v2/status", token, cancellationToken);
		if (status == null)
		{
			return new NodeSnapshot(health, ready, 0L, CatchingUp: false, Array.Empty<PartKey>(), port, 0L, 0L, StakeKnown: false, 0L, null, 0L, NextVersionSupported: true, "", 0L, SupplyKnown: false);
		}
		JsonElement value;
		long value2;
		long round = ((status.RootElement.TryGetProperty("last-round", out value) && value.TryGetInt64(out value2)) ? value2 : 0);
		JsonElement value3;
		long value4;
		long catchupNs = ((status.RootElement.TryGetProperty("catchup-time", out value3) && value3.TryGetInt64(out value4)) ? value4 : 0);
		bool catchingUp = catchupNs > 0;
		long nextRound = GetLong(status.RootElement, "next-version-round");
		JsonElement value5;
		bool nextSupported = !status.RootElement.TryGetProperty("next-version-supported", out value5) || value5.ValueKind != JsonValueKind.False;
		JsonElement value6;
		string nextVersion = ((status.RootElement.TryGetProperty("next-version", out value6) && value6.ValueKind == JsonValueKind.String) ? (value6.GetString() ?? "") : "");
		List<PartKey> parts = await ReadParticipationAsync(root, token, cancellationToken);
		long heartbeat = 0L;
		long stakeMicro = 0L;
		bool stakeKnown = false;
		bool? eligible = null;
		long onlineMicro = 0L;
		bool supplyKnown = false;
		if (ready && !catchingUp)
		{
			(heartbeat, stakeMicro, stakeKnown, eligible) = await ReadAccountsAsync(root, token, parts, cancellationToken);
			(onlineMicro, supplyKnown) = await ReadSupplyAsync(root, token, cancellationToken);
		}
		return new NodeSnapshot(health, ready, round, catchingUp, parts, port, heartbeat, stakeMicro, stakeKnown, catchupNs, eligible, nextRound, nextSupported, nextVersion, onlineMicro, supplyKnown);
	}

	public async Task<BlockReward?> ReadBlockAsync(string dataDirectory, long round, CancellationToken cancellationToken)
	{
		string text = ReadToken(dataDirectory);
		int num = ReadPort(dataDirectory);
		if (string.IsNullOrEmpty(text) || num <= 0)
		{
			return null;
		}
		using JsonDocument jsonDocument = await GetJsonAsync($"http://127.0.0.1:{num}/v2/blocks/{round}?format=json", text, cancellationToken);
		if (jsonDocument == null)
		{
			return null;
		}
		JsonElement item = jsonDocument.RootElement;
		if (item.TryGetProperty("block", out var value))
		{
			item = value;
		}
		string proposer = FirstString(item, "prp", "proposer");
		long payoutMicro = FirstInt(item, "pp", "proposer-payout");
		return new BlockReward(proposer, payoutMicro);
	}

	public async Task<decimal?> ReadPriceAsync(CancellationToken cancellationToken)
	{
		try
		{
			using JsonDocument jsonDocument = await GetPublicJsonAsync("https://api.coinbase.com/v2/prices/ALGO-USD/spot", cancellationToken);
			if (jsonDocument != null && jsonDocument.RootElement.TryGetProperty("data", out var value) && value.TryGetProperty("amount", out var value2) && decimal.TryParse(value2.GetString(), NumberStyles.Number, CultureInfo.InvariantCulture, out var result))
			{
				return result;
			}
		}
		catch
		{
		}
		try
		{
			using JsonDocument jsonDocument2 = await GetPublicJsonAsync("https://api.kraken.com/0/public/Ticker?pair=ALGOUSD", cancellationToken);
			if (jsonDocument2 == null || !jsonDocument2.RootElement.TryGetProperty("result", out var value3))
			{
				return null;
			}
			foreach (JsonProperty item in value3.EnumerateObject())
			{
				if (item.Value.TryGetProperty("c", out var value4) && value4.GetArrayLength() != 0 && decimal.TryParse(value4[0].GetString(), NumberStyles.Number, CultureInfo.InvariantCulture, out var result2))
				{
					return result2;
				}
			}
		}
		catch
		{
			return null;
		}
		return null;
	}

	private async Task<List<PartKey>> ReadParticipationAsync(string root, string token, CancellationToken cancellationToken)
	{
		List<PartKey> list = new List<PartKey>();
		using JsonDocument jsonDocument = await GetJsonAsync(root + "/v2/participation", token, cancellationToken);
		if (jsonDocument == null || jsonDocument.RootElement.ValueKind != JsonValueKind.Array)
		{
			return list;
		}
		foreach (JsonElement item in jsonDocument.RootElement.EnumerateArray())
		{
			JsonElement value;
			string text = (item.TryGetProperty("address", out value) ? (value.GetString() ?? "") : "");
			if (text.Length != 0)
			{
				list.Add(new PartKey(text, GetLong(item, "effective-first-valid"), GetLong(item, "effective-last-valid"), GetLong(item, "last-vote")));
			}
		}
		return list;
	}

	private async Task<(long Heartbeat, long StakeMicro, bool StakeKnown, bool? Eligible)> ReadAccountsAsync(string root, string token, IReadOnlyList<PartKey> keys, CancellationToken cancellationToken)
	{
		long newest = 0L;
		long stake = 0L;
		bool known = false;
		bool? eligible = null;
		HashSet<string> seen = new HashSet<string>(StringComparer.Ordinal);
		foreach (PartKey key in keys)
		{
			if (key.Address.Length == 0 || !seen.Add(key.Address))
			{
				continue;
			}
			using JsonDocument jsonDocument = await GetJsonAsync(root + "/v2/accounts/" + Uri.EscapeDataString(key.Address), token, cancellationToken);
			if (jsonDocument != null)
			{
				known = true;
				stake += GetLong(jsonDocument.RootElement, "amount");
				long @long = GetLong(jsonDocument.RootElement, "last-heartbeat");
				if (@long > newest)
				{
					newest = @long;
				}
				JsonElement value;
				bool flag = jsonDocument.RootElement.TryGetProperty("incentive-eligible", out value);
				if (flag)
				{
					JsonValueKind valueKind = value.ValueKind;
					bool flag2 = valueKind - 5 <= JsonValueKind.Object;
					flag = flag2;
				}
				if (flag)
				{
					bool boolean = value.GetBoolean();
					eligible = ((!eligible.HasValue) ? boolean : (eligible.Value && boolean));
				}
			}
		}
		return (Heartbeat: newest, StakeMicro: stake, StakeKnown: known, Eligible: eligible);
	}

	private async Task<(long Online, bool Known)> ReadSupplyAsync(string root, string token, CancellationToken cancellationToken)
	{
		using JsonDocument jsonDocument = await GetJsonAsync(root + "/v2/ledger/supply", token, cancellationToken);
		if (jsonDocument == null)
		{
			return (Online: 0L, Known: false);
		}
		long @long = GetLong(jsonDocument.RootElement, "online-money");
		return (Online: @long, Known: @long > 0);
	}

	private async Task<bool> GetOkAsync(string url, string token, CancellationToken cancellationToken)
	{
		try
		{
			using HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, url);
			request.Headers.TryAddWithoutValidation("X-Algo-API-Token", token);
			using HttpResponseMessage httpResponseMessage = await _http.SendAsync(request, cancellationToken);
			return httpResponseMessage.IsSuccessStatusCode;
		}
		catch
		{
			return false;
		}
	}

	private async Task<JsonDocument?> GetJsonAsync(string url, string token, CancellationToken cancellationToken)
	{
		_ = 3;
		try
		{
			using (HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, url))
			{
				request.Headers.TryAddWithoutValidation("X-Algo-API-Token", token);
				using HttpResponseMessage response = await _http.SendAsync(request, cancellationToken);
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
			IL_0301:
			JsonDocument result2;
			return result2;
		}
		catch
		{
			return null;
		}
	}

	private async Task<JsonDocument?> GetPublicJsonAsync(string url, CancellationToken cancellationToken)
	{
		using HttpResponseMessage response = await _http.SendAsync(new HttpRequestMessage(HttpMethod.Get, url), cancellationToken);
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

	private static string? ReadToken(string dataDirectory)
	{
		string[] array = new string[2] { "algod.admin.token", "algod.token" };
		foreach (string path in array)
		{
			try
			{
				string path2 = Path.Combine(dataDirectory, path);
				if (File.Exists(path2))
				{
					string text = File.ReadAllText(path2).Trim();
					if (text.Length > 0)
					{
						return text;
					}
				}
			}
			catch
			{
			}
		}
		return null;
	}

	private static int ReadPort(string dataDirectory)
	{
		try
		{
			string path = Path.Combine(dataDirectory, "config.json");
			if (File.Exists(path))
			{
				Match match = Regex.Match(File.ReadAllText(path), "\"EndpointAddress\"\\s*:\\s*\"([^\"]+)\"");
				if (match.Success && TryPort(match.Groups[1].Value, out var port))
				{
					return port;
				}
			}
		}
		catch
		{
		}
		try
		{
			string path2 = Path.Combine(dataDirectory, "algod.net");
			if (File.Exists(path2) && TryPort(File.ReadAllText(path2).Trim(), out var port2))
			{
				return port2;
			}
		}
		catch
		{
			return 0;
		}
		return 0;
	}

	private static bool TryPort(string endpoint, out int port)
	{
		port = 0;
		int num = endpoint.LastIndexOf(':');
		if (num < 0 || num == endpoint.Length - 1)
		{
			return false;
		}
		int num2 = num + 1;
		if (int.TryParse(endpoint.Substring(num2, endpoint.Length - num2), NumberStyles.None, CultureInfo.InvariantCulture, out port))
		{
			num2 = port;
			if (num2 > 0)
			{
				return num2 <= 65535;
			}
			return false;
		}
		return false;
	}

	private static long GetLong(JsonElement item, string name)
	{
		if (!item.TryGetProperty(name, out var value) || !value.TryGetInt64(out var value2))
		{
			return 0L;
		}
		return value2;
	}

	private static string? FirstString(JsonElement item, params string[] names)
	{
		foreach (string propertyName in names)
		{
			if (item.TryGetProperty(propertyName, out var value) && value.ValueKind == JsonValueKind.String)
			{
				return value.GetString();
			}
		}
		return null;
	}

	private static long FirstInt(JsonElement item, params string[] names)
	{
		foreach (string propertyName in names)
		{
			if (item.TryGetProperty(propertyName, out var value) && value.TryGetInt64(out var value2))
			{
				return value2;
			}
		}
		return 0L;
	}

	public async Task<NodeBuild?> ReadBuildAsync(string dataDirectory, CancellationToken cancellationToken)
	{
		string text = ReadToken(dataDirectory);
		int num = ReadPort(dataDirectory);
		if (string.IsNullOrEmpty(text) || num <= 0)
		{
			return null;
		}
		using JsonDocument jsonDocument = await GetJsonAsync($"http://127.0.0.1:{num}/versions", text, cancellationToken);
		if (jsonDocument == null || !jsonDocument.RootElement.TryGetProperty("build", out var value))
		{
			return null;
		}
		int num2 = (int)GetLong(value, "major");
		int num3 = (int)GetLong(value, "minor");
		int build = (int)GetLong(value, "build_number");
		if (num2 <= 0 && num3 <= 0)
		{
			return null;
		}
		return new NodeBuild(num2, num3, build);
	}

	public async Task<NodeBuild?> ReadLatestReleaseAsync(CancellationToken cancellationToken)
	{
		_ = 3;
		try
		{
			using (HttpRequestMessage request = new HttpRequestMessage(HttpMethod.Get, "https://api.github.com/repos/algorand/go-algorand/releases/latest"))
			{
				request.Headers.UserAgent.Add(new ProductInfoHeaderValue("InfoPanel-Algorand", "1.9"));
				request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/vnd.github+json"));
				using HttpResponseMessage response = await _slow.SendAsync(request, cancellationToken);
				if (!response.IsSuccessStatusCode)
				{
					return null;
				}
				Stream stream = await response.Content.ReadAsStreamAsync(cancellationToken);
				NodeBuild? result;
				try
				{
					using JsonDocument jsonDocument = await JsonDocument.ParseAsync(stream, default(JsonDocumentOptions), cancellationToken);
					result = (jsonDocument.RootElement.TryGetProperty("tag_name", out var value) ? ParseBuild(value.GetString()) : null);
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
			IL_0379:
			NodeBuild? result2;
			return result2;
		}
		catch
		{
			return null;
		}
	}

	public void Dispose()
	{
		_http.Dispose();
		_slow.Dispose();
	}

	private static NodeBuild? ParseBuild(string? tag)
	{
		if (string.IsNullOrEmpty(tag))
		{
			return null;
		}
		Match match = Regex.Match(tag, "(\\d+)\\.(\\d+)\\.(\\d+)");
		if (!match.Success)
		{
			return null;
		}
		return new NodeBuild(int.Parse(match.Groups[1].Value, CultureInfo.InvariantCulture), int.Parse(match.Groups[2].Value, CultureInfo.InvariantCulture), int.Parse(match.Groups[3].Value, CultureInfo.InvariantCulture));
	}
}
