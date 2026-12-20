using System;
using System.Collections.Generic;
using System.IO;

namespace InfoPanel.Algorand;

internal sealed class StatsStore
{
	private struct Bucket
	{
		public int Votes;

		public int Proposals;

		public int Created;

		public long RewardMicro;
	}

	private readonly record struct PaidBlock(long Unix, long RewardMicro);

	private readonly object _gate = new object();

	private readonly object _fileGate = new object();

	private readonly Dictionary<long, Bucket> _minutes = new Dictionary<long, Bucket>();

	private readonly Dictionary<long, PaidBlock> _blocks = new Dictionary<long, PaidBlock>();

	private readonly string _path;

	private long _logPosition;

	private bool _archiveDone;

	private bool _hasReward;

	private long _lastRewardMicro;

	private long _lastCreatedUnix;

	private bool _networkFilled;

	public long LogPosition
	{
		get
		{
			lock (_gate)
			{
				return _logPosition;
			}
		}
	}

	public bool ArchiveDone
	{
		get
		{
			lock (_gate)
			{
				return _archiveDone;
			}
		}
	}

	public bool HasReward
	{
		get
		{
			lock (_gate)
			{
				return _hasReward;
			}
		}
	}

	public long LastRewardMicro
	{
		get
		{
			lock (_gate)
			{
				return _lastRewardMicro;
			}
		}
	}

	public long LastCreatedUnix
	{
		get
		{
			lock (_gate)
			{
				return _lastCreatedUnix;
			}
		}
	}

	public long LastCreatedRound
	{
		get
		{
			lock (_gate)
			{
				long num = 0L;
				foreach (long key in _blocks.Keys)
				{
					if (key > num)
					{
						num = key;
					}
				}
				return num;
			}
		}
	}

	public bool NetworkFilled
	{
		get
		{
			lock (_gate)
			{
				return _networkFilled;
			}
		}
	}

	public StatsStore()
	{
		_path = Path.Combine(PluginFiles.Folder(), "algorand-node.history.bin");
		Load();
	}

	public LifetimeTotal AllTime()
	{
		lock (_gate)
		{
			int num = 0;
			long num2 = 0L;
			long num3 = long.MaxValue;
			foreach (PaidBlock value in _blocks.Values)
			{
				num++;
				num2 += value.RewardMicro;
				if (value.Unix < num3)
				{
					num3 = value.Unix;
				}
			}
			return new LifetimeTotal(num, num2, (num3 == long.MaxValue) ? 0 : num3);
		}
	}

	public bool NoteCreated(long round, DateTimeOffset when, long rewardMicro)
	{
		lock (_gate)
		{
			return InsertUnlocked(round, when.ToUnixTimeSeconds(), rewardMicro);
		}
	}

	public void RememberCreated(IReadOnlyList<FoundBlock> blocks)
	{
		lock (_gate)
		{
			foreach (FoundBlock block in blocks)
			{
				InsertUnlocked(block.Round, block.Unix, block.PayoutMicro);
			}
			_networkFilled = true;
			PruneUnlocked();
		}
	}

	public void Add(DateTimeOffset when, int votes, int proposals, int created, long rewardMicro)
	{
		if (votes == 0 && proposals == 0 && created == 0)
		{
			return;
		}
		long key = when.ToUnixTimeSeconds() / 60;
		lock (_gate)
		{
			if (!_minutes.TryGetValue(key, out var value))
			{
				value = default(Bucket);
			}
			value.Votes += votes;
			value.Proposals += proposals;
			value.Created += created;
			if (created > 0)
			{
				value.RewardMicro += rewardMicro;
				_lastRewardMicro = rewardMicro;
				_hasReward = true;
				long num = when.ToUnixTimeSeconds();
				if (num > _lastCreatedUnix)
				{
					_lastCreatedUnix = num;
				}
			}
			_minutes[key] = value;
		}
	}

	public void SetLogPosition(long position)
	{
		lock (_gate)
		{
			_logPosition = position;
		}
	}

	public void MarkArchiveDone()
	{
		lock (_gate)
		{
			_archiveDone = true;
		}
	}

	public int Count(Period period, DateTimeOffset now, CountKind kind)
	{
		return Count(period switch
		{
			Period.Hour => TimeSpan.FromHours(1.0), 
			Period.Day => TimeSpan.FromHours(24.0), 
			Period.Week => TimeSpan.FromDays(7.0), 
			Period.Month => TimeSpan.FromDays(30.0), 
			Period.Quarter => TimeSpan.FromDays(90.0), 
			Period.Year => TimeSpan.FromDays(365.0), 
			_ => TimeSpan.FromHours(1.0), 
		}, now, kind);
	}

	public int Count(TimeSpan window, DateTimeOffset now, CountKind kind)
	{
		long num = (now - window).ToUnixTimeSeconds() / 60;
		long num2 = now.ToUnixTimeSeconds() / 60;
		long startUnix = (now - window).ToUnixTimeSeconds();
		long endUnix = now.ToUnixTimeSeconds();
		lock (_gate)
		{
			if (kind == CountKind.Created)
			{
				return CountCreatedUnlocked(num, num2, startUnix, endUnix);
			}
			int num3 = 0;
			foreach (KeyValuePair<long, Bucket> minute in _minutes)
			{
				if (minute.Key >= num && minute.Key <= num2)
				{
					num3 += ((kind == CountKind.Votes) ? minute.Value.Votes : minute.Value.Proposals);
				}
			}
			return num3;
		}
	}

	public (long Minute, long Micro)[] Payouts(TimeSpan window, DateTimeOffset now)
	{
		long num = (now - window).ToUnixTimeSeconds() / 60;
		long num2 = now.ToUnixTimeSeconds() / 60;
		long num3 = (now - window).ToUnixTimeSeconds();
		long num4 = now.ToUnixTimeSeconds();
		List<(long, long)> list = new List<(long, long)>();
		lock (_gate)
		{
			if (!_networkFilled)
			{
				foreach (KeyValuePair<long, Bucket> minute in _minutes)
				{
					if (minute.Key >= num && minute.Key <= num2 && minute.Value.RewardMicro > 0 && minute.Value.Created > 0)
					{
						list.Add((minute.Key, minute.Value.RewardMicro));
					}
				}
			}
			foreach (PaidBlock value in _blocks.Values)
			{
				if (value.Unix >= num3 && value.Unix <= num4 && value.RewardMicro > 0)
				{
					list.Add((value.Unix / 60, value.RewardMicro));
				}
			}
		}
		list.Sort(((long Minute, long Micro) a, (long Minute, long Micro) b) => a.Minute.CompareTo(b.Minute));
		return list.ToArray();
	}

	public int[] CreatedByDay(int days, DateTimeOffset now)
	{
		if (days < 1)
		{
			days = 1;
		}
		DateTime start = now.ToLocalTime().Date.AddDays(1 - days);
		int[] array = new int[days];
		lock (_gate)
		{
			if (!_networkFilled)
			{
				foreach (KeyValuePair<long, Bucket> minute in _minutes)
				{
					if (minute.Value.Created != 0)
					{
						AddDay(array, start, days, minute.Key * 60, minute.Value.Created);
					}
				}
			}
			foreach (PaidBlock value in _blocks.Values)
			{
				AddDay(array, start, days, value.Unix, 1);
			}
			return array;
		}
	}

	public long SumReward(TimeSpan window, DateTimeOffset now)
	{
		long num = (now - window).ToUnixTimeSeconds() / 60;
		long num2 = now.ToUnixTimeSeconds() / 60;
		long num3 = (now - window).ToUnixTimeSeconds();
		long num4 = now.ToUnixTimeSeconds();
		lock (_gate)
		{
			long num5 = 0L;
			if (!_networkFilled)
			{
				foreach (KeyValuePair<long, Bucket> minute in _minutes)
				{
					if (minute.Key >= num && minute.Key <= num2 && minute.Value.Created != 0)
					{
						num5 += minute.Value.RewardMicro;
					}
				}
			}
			foreach (PaidBlock value in _blocks.Values)
			{
				if (value.Unix >= num3 && value.Unix <= num4)
				{
					num5 += value.RewardMicro;
				}
			}
			return num5;
		}
	}

	public TimeSpan HistoryLength(DateTimeOffset now)
	{
		lock (_gate)
		{
			if (_minutes.Count == 0)
			{
				return TimeSpan.Zero;
			}
			long num = long.MaxValue;
			foreach (long key in _minutes.Keys)
			{
				if (key < num)
				{
					num = key;
				}
			}
			long num2 = now.ToUnixTimeSeconds() / 60;
			return TimeSpan.FromMinutes(Math.Max(0L, num2 - num));
		}
	}

	public int PayoutStreak(DateTimeOffset now)
	{
		int[] array = CreatedByDay(400, now);
		int num = array.Length - 1;
		if (num >= 0 && array[num] == 0)
		{
			num--;
		}
		int num2 = 0;
		int num3 = num;
		while (num3 >= 0 && array[num3] != 0)
		{
			num2++;
			num3--;
		}
		return num2;
	}

	public void Save()
	{
		lock (_fileGate)
		{
			SaveCore();
		}
	}

	private void SaveCore()
	{
		long[] array;
		Bucket[] array2;
		long logPosition;
		bool archiveDone;
		bool hasReward;
		long lastRewardMicro;
		long lastCreatedUnix;
		lock (_gate)
		{
			array = new long[_minutes.Count];
			array2 = new Bucket[_minutes.Count];
			int num = 0;
			foreach (KeyValuePair<long, Bucket> minute in _minutes)
			{
				array[num] = minute.Key;
				array2[num] = minute.Value;
				num++;
			}
			logPosition = _logPosition;
			archiveDone = _archiveDone;
			hasReward = _hasReward;
			lastRewardMicro = _lastRewardMicro;
			lastCreatedUnix = _lastCreatedUnix;
			PruneUnlocked();
		}
		bool networkFilled;
		long[] array3;
		PaidBlock[] array4;
		lock (_gate)
		{
			networkFilled = _networkFilled;
			array3 = new long[_blocks.Count];
			array4 = new PaidBlock[_blocks.Count];
			int num2 = 0;
			foreach (KeyValuePair<long, PaidBlock> block in _blocks)
			{
				array3[num2] = block.Key;
				array4[num2] = block.Value;
				num2++;
			}
		}
		string text = _path + ".tmp";
		using (FileStream output = new FileStream(text, FileMode.Create, FileAccess.Write, FileShare.None))
		{
			using BinaryWriter binaryWriter = new BinaryWriter(output);
			binaryWriter.Write(1095518001);
			binaryWriter.Write(3);
			binaryWriter.Write(logPosition);
			binaryWriter.Write(archiveDone);
			binaryWriter.Write(hasReward);
			binaryWriter.Write(lastRewardMicro);
			binaryWriter.Write(lastCreatedUnix);
			binaryWriter.Write(networkFilled);
			binaryWriter.Write(array.Length);
			for (int i = 0; i < array.Length; i++)
			{
				binaryWriter.Write(array[i]);
				binaryWriter.Write(array2[i].Votes);
				binaryWriter.Write(array2[i].Proposals);
				binaryWriter.Write(array2[i].Created);
				binaryWriter.Write(array2[i].RewardMicro);
			}
			binaryWriter.Write(array3.Length);
			for (int j = 0; j < array3.Length; j++)
			{
				binaryWriter.Write(array3[j]);
				binaryWriter.Write(array4[j].Unix);
				binaryWriter.Write(array4[j].RewardMicro);
			}
		}
		File.Move(text, _path, overwrite: true);
	}

	private void Load()
	{
		if (!File.Exists(_path))
		{
			return;
		}
		try
		{
			using FileStream fileStream = new FileStream(_path, FileMode.Open, FileAccess.Read, FileShare.Read);
			using BinaryReader binaryReader = new BinaryReader(fileStream);
			if (binaryReader.ReadInt32() != 1095518001)
			{
				return;
			}
			int num = binaryReader.ReadInt32();
			if ((num < 1 || num > 3) ? true : false)
			{
				return;
			}
			_logPosition = binaryReader.ReadInt64();
			_archiveDone = binaryReader.ReadBoolean();
			_hasReward = binaryReader.ReadBoolean();
			_lastRewardMicro = binaryReader.ReadInt64();
			if (num >= 2)
			{
				_lastCreatedUnix = binaryReader.ReadInt64();
			}
			if (num >= 3)
			{
				_networkFilled = binaryReader.ReadBoolean();
			}
			int num2 = binaryReader.ReadInt32();
			if (num2 < 0 || num2 > 2000000)
			{
				return;
			}
			for (int i = 0; i < num2; i++)
			{
				long key = binaryReader.ReadInt64();
				Bucket bucket = default(Bucket);
				bucket.Votes = binaryReader.ReadInt32();
				bucket.Proposals = binaryReader.ReadInt32();
				bucket.Created = binaryReader.ReadInt32();
				bucket.RewardMicro = binaryReader.ReadInt64();
				Bucket value = bucket;
				_minutes[key] = value;
			}
			if (num >= 3 && fileStream.Position < fileStream.Length)
			{
				int num3 = binaryReader.ReadInt32();
				if ((num3 < 0 || num3 > 2000000) ? true : false)
				{
					return;
				}
				for (int j = 0; j < num3; j++)
				{
					long round = binaryReader.ReadInt64();
					long unix = binaryReader.ReadInt64();
					long rewardMicro = binaryReader.ReadInt64();
					InsertUnlocked(round, unix, rewardMicro);
				}
			}
			if (_lastCreatedUnix == 0L)
			{
				_lastCreatedUnix = LatestCreatedMinute() * 60;
			}
		}
		catch
		{
			_minutes.Clear();
			_logPosition = 0L;
			_archiveDone = false;
			_hasReward = false;
			_lastRewardMicro = 0L;
			_lastCreatedUnix = 0L;
			_networkFilled = false;
			_blocks.Clear();
		}
	}

	private bool InsertUnlocked(long round, long unix, long rewardMicro)
	{
		if (round <= 0 || unix <= 0 || _blocks.ContainsKey(round))
		{
			return false;
		}
		_blocks[round] = new PaidBlock(unix, rewardMicro);
		if (unix >= _lastCreatedUnix)
		{
			_lastCreatedUnix = unix;
			_lastRewardMicro = rewardMicro;
		}
		if (rewardMicro > 0)
		{
			_hasReward = true;
		}
		return true;
	}

	private int CountCreatedUnlocked(long startMinute, long endMinute, long startUnix, long endUnix)
	{
		int num = 0;
		foreach (PaidBlock value in _blocks.Values)
		{
			if (value.Unix >= startUnix && value.Unix <= endUnix)
			{
				num++;
			}
		}
		if (_networkFilled)
		{
			return num;
		}
		int num2 = 0;
		foreach (KeyValuePair<long, Bucket> minute in _minutes)
		{
			if (minute.Key >= startMinute && minute.Key <= endMinute)
			{
				num2 += minute.Value.Created;
			}
		}
		return num2 + num;
	}

	private static void AddDay(int[] counts, DateTime start, int days, long unix, int amount)
	{
		int num = (int)(DateTimeOffset.FromUnixTimeSeconds(unix).ToLocalTime().Date - start).TotalDays;
		if ((uint)num < (uint)days)
		{
			counts[num] += amount;
		}
	}

	private void PruneUnlocked()
	{
		long num = DateTimeOffset.UtcNow.AddDays(-420.0).ToUnixTimeSeconds();
		List<long> list = null;
		foreach (KeyValuePair<long, PaidBlock> block in _blocks)
		{
			if (block.Value.Unix < num)
			{
				if (list == null)
				{
					list = new List<long>();
				}
				list.Add(block.Key);
			}
		}
		if (list == null)
		{
			return;
		}
		foreach (long item in list)
		{
			_blocks.Remove(item);
		}
	}

	private long LatestCreatedMinute()
	{
		long num = 0L;
		foreach (KeyValuePair<long, Bucket> minute in _minutes)
		{
			if (minute.Value.Created > 0 && minute.Key > num)
			{
				num = minute.Key;
			}
		}
		return num;
	}
}
