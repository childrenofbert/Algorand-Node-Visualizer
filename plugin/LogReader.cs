using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

namespace InfoPanel.Algorand;

internal static class LogReader
{
	private static readonly byte[] VoteMarker = "pseudonode.makeVotes: "u8.ToArray();

	private static readonly byte[] ProposalMarker = "pseudonode.makeProposals: "u8.ToArray();

	private static readonly byte[] TimeMarker = "\"time\":\""u8.ToArray();

	private static readonly byte[] AtMarker = " at ("u8.ToArray();

	private static readonly byte[] ForRoundMarker = "for round "u8.ToArray();

	public static long Consume(string path, long start, Action<DateTimeOffset, int, int, long> onEvent, CancellationToken cancellationToken)
	{
		if (!File.Exists(path))
		{
			return start;
		}
		using FileStream fileStream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
		if (start < 0)
		{
			return 0L;
		}
		if (start > fileStream.Length)
		{
			return -1L;
		}
		fileStream.Seek(start, SeekOrigin.Begin);
		byte[] array = new byte[262144];
		List<byte> list = new List<byte>(4096);
		long result = start;
		while (!cancellationToken.IsCancellationRequested)
		{
			int num = fileStream.Read(array, 0, array.Length);
			if (num == 0)
			{
				break;
			}
			long num2 = fileStream.Position - num;
			int num3 = 0;
			for (int i = 0; i < num; i++)
			{
				if (array[i] == 10)
				{
					if (list.Count == 0)
					{
						Parse(array.AsSpan(num3, i - num3), onEvent);
					}
					else
					{
						list.AddRange(array.AsSpan(num3, i - num3).ToArray());
						Parse(CollectionsMarshalSpan(list), onEvent);
						list.Clear();
					}
					num3 = i + 1;
					result = num2 + num3;
				}
			}
			if (num3 < num)
			{
				list.AddRange(array.AsSpan(num3, num - num3).ToArray());
			}
			if (num == array.Length)
			{
				Thread.Sleep(80);
			}
		}
		return result;
	}

	private static ReadOnlySpan<byte> CollectionsMarshalSpan(List<byte> carry)
	{
		return CollectionsMarshal.AsSpan(carry);
	}

	private static void Parse(ReadOnlySpan<byte> line, Action<DateTimeOffset, int, int, long> onEvent)
	{
		if (line.Length > 0)
		{
			if (line[line.Length - 1] == 13)
			{
				line = line.Slice(0, line.Length - 1);
			}
		}
		if (line.Length == 0)
		{
			return;
		}
		bool flag = Contains(line, VoteMarker);
		bool flag2 = !flag && Contains(line, ProposalMarker);
		if (!flag && !flag2)
		{
			return;
		}
		byte[] array = (flag ? VoteMarker : ProposalMarker);
		int num = IndexOf(line, array);
		if (num < 0)
		{
			return;
		}
		int start = num + array.Length;
		int num2 = ReadInt(line, start);
		if (num2 <= 0)
		{
			return;
		}
		int num3 = IndexOf(line, TimeMarker);
		if (num3 < 0)
		{
			return;
		}
		num3 += TimeMarker.Length;
		int i;
		for (i = num3; i < line.Length && line[i] != 34; i++)
		{
		}
		if (i <= num3)
		{
			return;
		}
		Encoding uTF = Encoding.UTF8;
		int num4 = num3;
		if (DateTimeOffset.TryParse(uTF.GetString(line.Slice(num4, i - num4)), CultureInfo.InvariantCulture, DateTimeStyles.RoundtripKind, out var result))
		{
			if (flag)
			{
				onEvent(result, num2, 0, 0L);
				return;
			}
			int num5 = IndexOf(line, ForRoundMarker);
			int num6 = ((num5 < 0) ? IndexOf(line, AtMarker) : (-1));
			int num7 = ((num5 >= 0) ? (num5 + ForRoundMarker.Length) : ((num6 < 0) ? (-1) : (num6 + AtMarker.Length)));
			long arg = ((num7 < 0) ? 0 : ReadLong(line, num7));
			onEvent(result, 0, num2, arg);
		}
	}

	private static long ReadLong(ReadOnlySpan<byte> line, int start)
	{
		long num = 0L;
		int i = start;
		if (i >= line.Length || line[i] < 48 || line[i] > 57)
		{
			return 0L;
		}
		for (; i < line.Length && line[i] >= 48 && line[i] <= 57; i++)
		{
			num = num * 10 + (line[i] - 48);
		}
		return num;
	}

	private static int ReadInt(ReadOnlySpan<byte> line, int start)
	{
		int num = 0;
		int i = start;
		if (i >= line.Length || line[i] < 48 || line[i] > 57)
		{
			return 0;
		}
		for (; i < line.Length && line[i] >= 48 && line[i] <= 57; i++)
		{
			num = num * 10 + (line[i] - 48);
		}
		return num;
	}

	private static bool Contains(ReadOnlySpan<byte> haystack, byte[] needle)
	{
		return IndexOf(haystack, needle) >= 0;
	}

	private static int IndexOf(ReadOnlySpan<byte> haystack, byte[] needle)
	{
		if (needle.Length == 0 || haystack.Length < needle.Length)
		{
			return -1;
		}
		for (int i = 0; i <= haystack.Length - needle.Length; i++)
		{
			if (haystack[i] == needle[0] && haystack.Slice(i, needle.Length).SequenceEqual(needle))
			{
				return i;
			}
		}
		return -1;
	}
}
