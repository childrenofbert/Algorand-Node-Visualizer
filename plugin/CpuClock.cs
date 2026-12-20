using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;

namespace InfoPanel.Algorand;

internal static class CpuClock
{
	private readonly record struct CoreCounters(nint Frequency, nint Performance, nint Actual);

	[StructLayout(LayoutKind.Explicit)]
	private struct FormattedValue
	{
		[FieldOffset(0)]
		public uint CStatus;

		[FieldOffset(8)]
		public double DoubleValue;
	}

	private const uint PdhFmtDouble = 512u;

	private const uint PdhMoreData = 2147485650u;

	private static readonly object Gate = new object();

	private static nint _query;

	private static long _lastSample;

	private static readonly List<CoreCounters> Cores = new List<CoreCounters>();

	public static float HighestMhz()
	{
		if (OperatingSystem.IsLinux())
		{
			return LinuxHighestMhz();
		}
		lock (Gate)
		{
			try
			{
				if (_query == IntPtr.Zero && !Open())
				{
					return 0f;
				}
				long tickCount = Environment.TickCount64;
				if (tickCount - _lastSample < 400)
				{
					return 0f;
				}
				if (PdhCollectQueryData(_query) != 0)
				{
					return 0f;
				}
				_lastSample = tickCount;
				float num = 0f;
				foreach (CoreCounters core in Cores)
				{
					if (TryRead(core.Frequency, out var value) && !(value <= 0.0) && TryRead(core.Performance, out var value2) && !(value2 <= 0.0))
					{
						float num2 = (float)(value * value2 / 100.0);
						if (core.Actual != IntPtr.Zero && TryRead(core.Actual, out var value3) && value3 > (double)num2)
						{
							num2 = (float)value3;
						}
						if (num2 > num)
						{
							num = num2;
						}
					}
				}
				return num;
			}
			catch
			{
				CloseUnlocked();
				return 0f;
			}
		}
	}

	private static float LinuxHighestMhz()
	{
		float num = 0f;
		try
		{
			if (Directory.Exists("/sys/devices/system/cpu"))
			{
				foreach (string item in Directory.EnumerateDirectories("/sys/devices/system/cpu"))
				{
					if (IsCpuFolder(Path.GetFileName(item)))
					{
						float num2 = ReadKhz(Path.Combine(item, "cpufreq", "scaling_cur_freq"));
						if (num2 <= 0f)
						{
							num2 = ReadKhz(Path.Combine(item, "cpufreq", "cpuinfo_cur_freq"));
						}
						float num3 = num2 / 1000f;
						if (num3 > num)
						{
							num = num3;
						}
					}
				}
			}
		}
		catch
		{
			num = 0f;
		}
		if (num > 0f)
		{
			return num;
		}
		try
		{
			foreach (string item2 in File.ReadLines("/proc/cpuinfo"))
			{
				if (!item2.StartsWith("cpu MHz", StringComparison.Ordinal))
				{
					continue;
				}
				int num4 = item2.IndexOf(':');
				if (num4 >= 0)
				{
					string text = item2;
					int num5 = num4 + 1;
					if (float.TryParse(text.Substring(num5, text.Length - num5).Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out var result) && result > num)
					{
						num = result;
					}
				}
			}
			return num;
		}
		catch
		{
			return num;
		}
	}

	private static bool IsCpuFolder(string name)
	{
		if (name.Length < 4 || !name.StartsWith("cpu", StringComparison.Ordinal))
		{
			return false;
		}
		for (int i = 3; i < name.Length; i++)
		{
			if (!char.IsDigit(name[i]))
			{
				return false;
			}
		}
		return true;
	}

	private static float ReadKhz(string path)
	{
		try
		{
			if (!File.Exists(path))
			{
				return 0f;
			}
			float result;
			return float.TryParse(File.ReadAllText(path).Trim(), NumberStyles.Float, CultureInfo.InvariantCulture, out result) ? result : 0f;
		}
		catch
		{
			return 0f;
		}
	}

	public static void Close()
	{
		lock (Gate)
		{
			CloseUnlocked();
		}
	}

	private static bool Open()
	{
		if (PdhOpenQuery(null, IntPtr.Zero, out _query) != 0)
		{
			return false;
		}
		string[] array = Expand("\\Processor Information(*)\\Processor Frequency");
		string[] paths = Expand("\\Processor Information(*)\\% Processor Performance");
		string[] paths2 = Expand("\\Processor Information(*)\\Actual Frequency");
		Dictionary<string, string> dictionary = Map(paths);
		Dictionary<string, string> dictionary2 = Map(paths2);
		string[] array2 = array;
		foreach (string path in array2)
		{
			string text = InstanceOf(path);
			if (text.Length != 0 && !text.Contains("_Total", StringComparison.OrdinalIgnoreCase) && dictionary.TryGetValue(text, out var value) && PdhAddEnglishCounter(_query, path, IntPtr.Zero, out var counter) == 0 && PdhAddEnglishCounter(_query, value, IntPtr.Zero, out var counter2) == 0)
			{
				nint counter3 = IntPtr.Zero;
				if (dictionary2.TryGetValue(text, out var value2))
				{
					PdhAddEnglishCounter(_query, value2, IntPtr.Zero, out counter3);
				}
				Cores.Add(new CoreCounters(counter, counter2, counter3));
			}
		}
		if (Cores.Count == 0)
		{
			CloseUnlocked();
			return false;
		}
		PdhCollectQueryData(_query);
		_lastSample = Environment.TickCount64;
		return true;
	}

	private static Dictionary<string, string> Map(string[] paths)
	{
		Dictionary<string, string> dictionary = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
		foreach (string text in paths)
		{
			string text2 = InstanceOf(text);
			if (text2.Length > 0 && !text2.Contains("_Total", StringComparison.OrdinalIgnoreCase))
			{
				dictionary[text2] = text;
			}
		}
		return dictionary;
	}

	private static void CloseUnlocked()
	{
		Cores.Clear();
		_lastSample = 0L;
		if (_query != IntPtr.Zero)
		{
			PdhCloseQuery(_query);
			_query = IntPtr.Zero;
		}
	}

	private static bool TryRead(nint counter, out double value)
	{
		value = 0.0;
		if (PdhGetFormattedCounterValue(counter, 512u, out var _, out var value2) != 0 || (value2.CStatus != 0 && value2.CStatus != 1))
		{
			return false;
		}
		value = value2.DoubleValue;
		return true;
	}

	private static string[] Expand(string wildcard)
	{
		uint pathListLength = 0u;
		if (PdhExpandWildCardPath(null, wildcard, IntPtr.Zero, ref pathListLength, 0u) != 2147485650u || pathListLength < 2)
		{
			return Array.Empty<string>();
		}
		nint num = Marshal.AllocHGlobal((int)(pathListLength * 2));
		try
		{
			if (PdhExpandWildCardPath(null, wildcard, num, ref pathListLength, 0u) != 0)
			{
				return Array.Empty<string>();
			}
			return (Marshal.PtrToStringUni(num, (int)pathListLength) ?? "").Split('\0', StringSplitOptions.RemoveEmptyEntries);
		}
		finally
		{
			Marshal.FreeHGlobal(num);
		}
	}

	private static string InstanceOf(string path)
	{
		int num = path.IndexOf('(');
		int num2 = path.IndexOf(')', num + 1);
		if (num < 0 || num2 < 0)
		{
			return "";
		}
		int num3 = num + 1;
		return path.Substring(num3, num2 - num3);
	}

	[DllImport("pdh.dll", CharSet = CharSet.Unicode)]
	private static extern uint PdhOpenQuery(string? dataSource, nint userData, out nint query);

	[DllImport("pdh.dll", CharSet = CharSet.Unicode)]
	private static extern uint PdhAddEnglishCounter(nint query, string path, nint userData, out nint counter);

	[DllImport("pdh.dll", CharSet = CharSet.Unicode)]
	private static extern uint PdhExpandWildCardPath(string? dataSource, string path, nint expanded, ref uint pathListLength, uint flags);

	[DllImport("pdh.dll")]
	private static extern uint PdhCollectQueryData(nint query);

	[DllImport("pdh.dll")]
	private static extern uint PdhGetFormattedCounterValue(nint counter, uint format, out uint counterType, out FormattedValue value);

	[DllImport("pdh.dll")]
	private static extern uint PdhCloseQuery(nint query);
}
