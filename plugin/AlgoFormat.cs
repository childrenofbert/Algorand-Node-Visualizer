using System;
using System.Globalization;
using System.Runtime.CompilerServices;

namespace InfoPanel.Algorand;

internal static class AlgoFormat
{
	public static string Price(decimal price)
	{
		if (!(price >= 1m))
		{
			return price.ToString("'$'0.0000", CultureInfo.InvariantCulture);
		}
		return price.ToString("'$'0.00", CultureInfo.InvariantCulture);
	}

	public static string Dollars(decimal amount)
	{
		return amount.ToString("'$'0.00", CultureInfo.InvariantCulture);
	}

	public static string WholeDollars(decimal amount)
	{
		return Math.Round(amount, 0, MidpointRounding.AwayFromZero).ToString("'$'#,##0", CultureInfo.InvariantCulture);
	}

	public static string Reward(long microAlgo)
	{
		return ((decimal)microAlgo / 1000000m).ToString("0.000' ALGO'", CultureInfo.InvariantCulture);
	}

	public static string Share(decimal pct)
	{
		string text = ((pct >= 1m) ? "0.00" : "0.0000");
		return pct.ToString(text, CultureInfo.InvariantCulture) + "%";
	}

	public static string OnlineStake(long microAlgo)
	{
		decimal num = (decimal)microAlgo / 1000000m;
		if (num >= 1000000000m)
		{
			return (num / 1000000000m).ToString("0.00", CultureInfo.InvariantCulture) + "B ALGO";
		}
		if (num >= 1000000m)
		{
			return (num / 1000000m).ToString("0.0", CultureInfo.InvariantCulture) + "M ALGO";
		}
		return ((long)Math.Round(num, 0, MidpointRounding.AwayFromZero)).ToString(CultureInfo.InvariantCulture) + " ALGO";
	}

	public static string Behind(long seconds)
	{
		if (seconds <= 0)
		{
			return "0 s";
		}
		if (seconds < 90)
		{
			return seconds.ToString(CultureInfo.InvariantCulture) + " s";
		}
		return Age(TimeSpan.FromSeconds(seconds), "12h 28m");
	}

	public static string Upgrade(long lastRound, long nextRound, bool supported, double roundSeconds, string version)
	{
		if (nextRound <= lastRound || roundSeconds <= 0.0)
		{
			return "None scheduled";
		}
		double num = (double)(nextRound - lastRound) * roundSeconds / 86400.0;
		string text = ((num >= 2.0) ? $"{Math.Floor(num):0} days" : ((num >= 1.0 / 24.0) ? $"{Math.Max(1.0, Math.Floor(num * 24.0)):0} hours" : "soon"));
		int length = version.Length;
		string text2 = ((length > 0 && length <= 18 && !version.Contains("://", StringComparison.Ordinal)) ? (version + " ") : "");
		if (!supported)
		{
			return "Stops in " + text;
		}
		return text2 + "in " + text;
	}

	public static string Expected(double blocks)
	{
		return blocks.ToString("0.0", CultureInfo.InvariantCulture);
	}

	public static string Chance(double percent)
	{
		return Math.Round(Math.Clamp(percent, 0.0, 100.0)).ToString("0", CultureInfo.InvariantCulture) + "%";
	}

	public static string Gap(double seconds)
	{
		if (seconds < 1.0)
		{
			return "0s";
		}
		int num = (int)Math.Round(seconds);
		int num2 = num / 60;
		if (num2 < 1)
		{
			return num + "s";
		}
		if (num2 < 60)
		{
			return num2 + "m";
		}
		int num3 = num2 / 60;
		int num4 = num2 % 60;
		if (num3 < 48)
		{
			if (num4 != 0)
			{
				return num3 + "h " + num4 + "m";
			}
			return num3 + "h";
		}
		int num5 = num3 / 24;
		int num6 = num3 % 24;
		if (num6 != 0)
		{
			return num5 + "d " + num6 + "h";
		}
		return num5 + "d";
	}

	public static string Apy(double percent)
	{
		return percent.ToString("0.0", CultureInfo.InvariantCulture) + "%";
	}

	public static string Luck(double blocks)
	{
		if (blocks > 0.05)
		{
			return "Ahead " + blocks.ToString("0.0", CultureInfo.InvariantCulture);
		}
		if (blocks < -0.05)
		{
			return "Behind " + Math.Abs(blocks).ToString("0.0", CultureInfo.InvariantCulture);
		}
		return "On pace";
	}

	public static string WinRate(int created, int proposed)
	{
		if (proposed <= 0)
		{
			return "—";
		}
		return ((decimal)created / (decimal)proposed * 100m).ToString("0.#", CultureInfo.InvariantCulture) + "%";
	}

	public static string Percent(decimal pct)
	{
		return pct.ToString("+0.0;-0.0;0.0", CultureInfo.InvariantCulture) + "%";
	}

	public static string Age(TimeSpan age, string style)
	{
		if (age < TimeSpan.Zero)
		{
			age = TimeSpan.Zero;
		}
		long num = (long)age.TotalSeconds;
		long num2 = num / 3600;
		long num3 = num % 3600 / 60;
		long num4 = num % 60;
		switch (style)
		{
		case "12h 28m 10s":
			return Words(num2, num3, num4, withSeconds: true);
		case "748 min":
			return (num / 60).ToString(CultureInfo.InvariantCulture) + " min";
		case "12:28:10":
		{
			IFormatProvider invariantCulture = CultureInfo.InvariantCulture;
			DefaultInterpolatedStringHandler handler = new DefaultInterpolatedStringHandler(2, 3, invariantCulture);
			handler.AppendFormatted(num2);
			handler.AppendLiteral(":");
			handler.AppendFormatted(num3, "00");
			handler.AppendLiteral(":");
			handler.AppendFormatted(num4, "00");
			return string.Create(invariantCulture, ref handler);
		}
		default:
			return Words(num2, num3, num4, withSeconds: false);
		}
	}

	private static string Words(long hours, long minutes, long seconds, bool withSeconds)
	{
		if (hours > 0)
		{
			if (withSeconds)
			{
				return $"{hours}h {minutes}m {seconds}s";
			}
			return $"{hours}h {minutes}m";
		}
		if (minutes > 0)
		{
			if (withSeconds)
			{
				return $"{minutes}m {seconds}s";
			}
			return $"{minutes}m";
		}
		return $"{seconds}s";
	}
}
