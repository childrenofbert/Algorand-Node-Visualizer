using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using InfoPanel.Plugins;
using InfoPanel.Plugins.Graphics;
using SkiaSharp;

namespace InfoPanel.Algorand;

public sealed class AlgorandPlugin : BasePlugin, IPluginImageProvider, IPluginConfigurable
{
	private static readonly (Period Period, string Id, string Name)[] Periods = new(Period, string, string)[6]
	{
		(Period.Hour, "hour", "past hour"),
		(Period.Day, "day", "past 24 hours"),
		(Period.Week, "week", "past 7 days"),
		(Period.Month, "month", "past 30 days"),
		(Period.Quarter, "quarter", "past 90 days"),
		(Period.Year, "year", "past 365 days")
	};

	private static readonly string[] LookLabels = new string[12]
	{
		"Teal and gold", "Gold", "Ice", "Ember", "Plain", "Burst", "Medal", "Ribbon", "Confetti", "Ticket",
		"Spotlight", "Custom picture"
	};

	private static readonly string[] IntroLabels = new string[7] { "Fade", "Pop", "Rise", "Drop", "Zoom", "Slide in", "Snap" };

	private static readonly string[] OutroLabels = new string[6] { "Fade", "Shrink", "Fall", "Zoom out", "Slide out", "Snap" };

	private static readonly string[] LengthLabels = new string[3] { "Short", "Normal", "Long" };

	private static readonly string[] TimeFormats = new string[4] { "12h 28m", "12h 28m 10s", "748 min", "12:28:10" };

	private static readonly string[] ClockUnits = new string[2] { "MHz", "GHz" };

	private readonly PluginText _block = new PluginText("block", "Current block", "—");

	private readonly PluginText _status = new PluginText("status", "Status", "Stopped");

	private readonly PluginText _mood = new PluginText("mood", "Mood", "—");

	private readonly PluginSensor _stake = new PluginSensor("stake", "Current stake", 0f, "ALGO");

	private readonly PluginText _stakeUsd = new PluginText("stake-usd", "Stake in dollars", "—");

	private readonly PluginText _heartbeat = new PluginText("heartbeat-age", "Time since heartbeat", "—");

	private readonly PluginText _voteAge = new PluginText("vote-age", "Time since last vote", "—");

	private readonly PluginSensor _voteCoverage = new PluginSensor("vote-coverage", "Vote coverage", 0f, "%");

	private readonly PluginText _incentive = new PluginText("incentive", "Incentive eligible", "—");

	private readonly PluginText _behind = new PluginText("behind", "Seconds behind", "—");

	private readonly PluginText _upgrade = new PluginText("upgrade", "Upgrade due", "—");

	private readonly PluginText _blockTime = new PluginText("block-time", "Block time", "—");

	private readonly PluginText _price = new PluginText("price", "ALGO price", "—");

	private readonly PluginText _changeHour = new PluginText("price-change-hour", "Change past hour", "—");

	private readonly PluginText _changeDay = new PluginText("price-change-day", "Change past 24 hours", "—");

	private readonly PluginText _changeWeek = new PluginText("price-change-week", "Change past 7 days", "—");

	private readonly PluginText _changeMonth = new PluginText("price-change-month", "Change past 30 days", "—");

	private readonly PluginText _changeYear = new PluginText("price-change-year", "Change past 365 days", "—");

	private readonly PluginText _reward = new PluginText("last-reward", "Last reward", "—");

	private readonly PluginText _payoutUsd = new PluginText("payout-usd", "Last payout in dollars", "—");

	private readonly PluginText _sinceBlock = new PluginText("since-block", "Time since last block", "—");

	private readonly PluginSensor _keyDays = new PluginSensor("key-days", "Key days left", 0f, " days");

	private readonly PluginText _keyDate = new PluginText("key-date", "Key expiry", "—");

	private readonly PluginText _nodeVersion = new PluginText("node-version", "Node version", "—");

	private readonly PluginSensor[] _votes = CreateCounters("votes", "Votes");

	private readonly PluginSensor[] _proposed = CreateCounters("proposed", "Blocks proposed");

	private readonly PluginSensor[] _created = CreateCounters("created", "Blocks created");

	private readonly PluginSensor[] _winRate = CreateCounters("win", "Win rate", "%");

	private readonly PluginText _earnedDay = new PluginText("earned-day", "Earned past 24 hours", "—");

	private readonly PluginText _earnedWeek = new PluginText("earned-week", "Earned past 7 days", "—");

	private readonly PluginText _earnedMonth = new PluginText("earned-month", "Earned past 30 days", "—");

	private readonly PluginText _earnedDayUsd = new PluginText("earned-day-usd", "Earned past 24 hours in dollars", "—");

	private readonly PluginText _earnedWeekUsd = new PluginText("earned-week-usd", "Earned past 7 days in dollars", "—");

	private readonly PluginText _earnedMonthUsd = new PluginText("earned-month-usd", "Earned past 30 days in dollars", "—");

	private readonly PluginText _earnedQuarterUsd = new PluginText("earned-quarter-usd", "Earned past 90 days in dollars", "—");

	private readonly PluginText _earnedYearUsd = new PluginText("earned-year-usd", "Earned past year in dollars", "—");

	private readonly PluginText _earnedAllUsd = new PluginText("earned-all-usd", "Earned all time in dollars", "—");

	private readonly PluginSensor _createdAll = new PluginSensor("created-all", "All-time blocks", 0f, (string)null);

	private readonly PluginText _earnedAll = new PluginText("earned-all", "All-time earned", "—");

	private readonly PluginSensor _expectedDay = new PluginSensor("expected-day", "Expected past 24 hours", 0f, (string)null);

	private readonly PluginSensor _expectedWeek = new PluginSensor("expected-week", "Expected past 7 days", 0f, (string)null);

	private readonly PluginSensor _expectedMonth = new PluginSensor("expected-month", "Expected past 30 days", 0f, (string)null);

	private readonly PluginText _luck = new PluginText("luck-today", "Luck today", "—");

	private readonly PluginSensor _noBlock = new PluginSensor("no-block", "No block probability", 0f, "%");

	private readonly PluginText _blockGap = new PluginText("block-gap", "Expected between blocks", "—");

	private readonly PluginText _nextBlock = new PluginText("next-block", "Next block", "—");

	private readonly PluginSensor _hourChance = new PluginSensor("hour-chance", "Chance of a block this hour", 0f, "%");

	private readonly PluginSensor _apyWeek = new PluginSensor("apy-week", "APY past 7 days", 0f, "%");

	private readonly PluginSensor _apyMonth = new PluginSensor("apy-month", "APY past 30 days", 0f, "%");

	private readonly PluginSensor _apyQuarter = new PluginSensor("apy-quarter", "APY past 90 days", 0f, "%");

	private readonly PluginSensor _apyYear = new PluginSensor("apy-year", "APY past 365 days", 0f, "%");

	private readonly PluginSensor _streak = new PluginSensor("streak", "Payout streak", 0f, " days");

	private readonly PluginText _onlineStake = new PluginText("online-stake", "Online stake", "—");

	private readonly PluginText _share = new PluginText("stake-share", "Your share of online stake", "—");

	private readonly PluginText _cpuClock = new PluginText("clock", "Highest core clock", "—");

	private readonly PluginSensor _diskUsed = new PluginSensor("disk-used", "Node data size", 0f, "GB");

	private readonly PluginSensor _diskFree = new PluginSensor("disk-free", "Free space on node drive", 0f, "GB");

	private readonly NodeClient _node = new NodeClient();

	private readonly ProposalLookup _proposals = new ProposalLookup();

	private readonly StatsStore _stats = new StatsStore();

	private readonly RewardPainter _painter = new RewardPainter();

	private readonly CelebrationPicture _picture = new CelebrationPicture();

	private readonly PriceHistory _prices = new PriceHistory();

	private readonly CancellationTokenSource _lifetime = new CancellationTokenSource();

	private readonly object _priceGate = new object();

	private IPluginImageWriter? _rewardWriter;

	private readonly Dictionary<string, IPluginImageWriter> _chartWriters = new Dictionary<string, IPluginImageWriter>();

	private DateTime _lastChartUtc = DateTime.MinValue;

	private string _dataFolder = "";

	private bool _celebration = true;

	private string _lookLabel = "Teal and gold";

	private string _introLabel = "Fade";

	private string _outroLabel = "Fade";

	private string _lengthLabel = "Normal";

	private string _timeFormat = "12h 28m";

	private string _clockUnit = "MHz";

	private string _colorSynced = "green";

	private string _colorSyncing = "yellow";

	private string _colorStopped = "red";

	private string _colorNoAccess = "red";

	private SKColor _syncedColor = new SKColor((byte)61, (byte)220, (byte)120);

	private SKColor _syncingColor = new SKColor((byte)245, (byte)196, (byte)54);

	private SKColor _stoppedColor = new SKColor(byte.MaxValue, (byte)84, (byte)84);

	private SKColor _noAccessColor = new SKColor(byte.MaxValue, (byte)84, (byte)84);

	private float _cpuMhz;

	private string _typedPicture = "";

	private string _chosenPicture = CelebrationFile.Load();

	private CelebrationLook _look;

	private string? _activeDataDir;

	private Task? _scanTask;

	private Task? _priceTask;

	private Task? _historyTask;

	private Task? _versionTask;

	private Task? _diskTask;

	private volatile string[] _addresses = Array.Empty<string>();

	private volatile bool _scanDone;

	private DateTime _lastPollUtc = DateTime.MinValue;

	private DateTime _lastRefreshUtc = DateTime.MinValue;

	private DateTime _lastSaveUtc = DateTime.MinValue;

	private long _seenRound;

	private double _roundSeconds = 2.9;

	private DateTime _roundSampleUtc;

	private long _roundSample;

	private List<PartKey> _keys = new List<PartKey>();

	private string _priceText = "—";

	private decimal _priceUsd;

	private readonly RoundClock _heartbeatClock = new RoundClock();

	private readonly RoundClock _voteClock = new RoundClock();

	private bool _paceKnown;

	private long _stakeMicro;

	private bool _stakeKnown;

	private long _onlineMicro;

	private bool _supplyKnown;

	private bool? _eligible;

	private long _catchupNs;

	private bool _statusKnown;

	private volatile bool _pollSeen;

	private volatile bool _algodRunning;

	private volatile bool _nodeSettled;

	private bool _logLive;

	private long _statusRound;

	private long _nextRound;

	private bool _nextSupported = true;

	private string _nextVersion = "";

	private bool _luckKnown;

	private double _luckDelta;

	private readonly Queue<VoteMark> _voteMarks = new Queue<VoteMark>();

	private readonly HashSet<long> _proposedRounds = new HashSet<long>();

	private readonly object _proposalGate = new object();

	private long _voteMarkRound = -1L;

	private string _versionText = "—";

	private long _diskUsedBytes = -1L;

	private long _diskFreeBytes = -1L;

	private FanfareKind _fanfare;

	private DateTime _fanfareStartUtc;

	private double _fanfareSeconds = 4.2;

	private double _fanfareAlgo;

	private bool _idleDrawn;

	public override TimeSpan UpdateInterval => TimeSpan.FromMilliseconds(66.0);

	public IReadOnlyList<PluginImageDescriptor> ImageDescriptors { get; } = new PluginImageDescriptor[14]
	{
		new PluginImageDescriptor("reward", "Reward celebration", 800, 250),
		new PluginImageDescriptor("status-color", "Status in color", 800, 160),
		new PluginImageDescriptor("status-lights", "Status light", 480, 480),
		new PluginImageDescriptor("price-24h", "Price past 24 hours", 800, 200),
		new PluginImageDescriptor("price-7d", "Price past 7 days", 800, 200),
		new PluginImageDescriptor("price-30d", "Price past 30 days", 800, 200),
		new PluginImageDescriptor("price-365d", "Price past 365 days", 800, 200),
		new PluginImageDescriptor("created-7d", "Blocks created past 7 days", 800, 200),
		new PluginImageDescriptor("created-30d", "Blocks created past 30 days", 800, 200),
		new PluginImageDescriptor("luck-meter", "Luck meter", 800, 160),
		new PluginImageDescriptor("streak-marks", "Payout streak", 800, 150),
		new PluginImageDescriptor("stake-bar", "Share of online stake", 800, 130),
		new PluginImageDescriptor("upgrade-ring", "Upgrade countdown", 800, 200),
		new PluginImageDescriptor("payout-spark", "Payout marks", 800, 160)
	};


	public IReadOnlyList<PluginConfigProperty> ConfigProperties
	{
		get
		{
			//IL_0009: Unknown result type (might be due to invalid IL or missing references)
			//IL_000e: Unknown result type (might be due to invalid IL or missing references)
			//IL_0019: Unknown result type (might be due to invalid IL or missing references)
			//IL_0024: Unknown result type (might be due to invalid IL or missing references)
			//IL_002f: Unknown result type (might be due to invalid IL or missing references)
			//IL_0036: Unknown result type (might be due to invalid IL or missing references)
			//IL_0042: Unknown result type (might be due to invalid IL or missing references)
			//IL_004e: Expected O, but got Unknown
			//IL_0050: Unknown result type (might be due to invalid IL or missing references)
			//IL_0055: Unknown result type (might be due to invalid IL or missing references)
			//IL_0060: Unknown result type (might be due to invalid IL or missing references)
			//IL_006b: Unknown result type (might be due to invalid IL or missing references)
			//IL_0076: Unknown result type (might be due to invalid IL or missing references)
			//IL_007d: Unknown result type (might be due to invalid IL or missing references)
			//IL_0089: Unknown result type (might be due to invalid IL or missing references)
			//IL_0095: Expected O, but got Unknown
			//IL_0097: Unknown result type (might be due to invalid IL or missing references)
			//IL_009c: Unknown result type (might be due to invalid IL or missing references)
			//IL_00a7: Unknown result type (might be due to invalid IL or missing references)
			//IL_00b2: Unknown result type (might be due to invalid IL or missing references)
			//IL_00bd: Unknown result type (might be due to invalid IL or missing references)
			//IL_00c4: Unknown result type (might be due to invalid IL or missing references)
			//IL_00d0: Unknown result type (might be due to invalid IL or missing references)
			//IL_00dc: Expected O, but got Unknown
			//IL_00de: Unknown result type (might be due to invalid IL or missing references)
			//IL_00e3: Unknown result type (might be due to invalid IL or missing references)
			//IL_00ee: Unknown result type (might be due to invalid IL or missing references)
			//IL_00f9: Unknown result type (might be due to invalid IL or missing references)
			//IL_0104: Unknown result type (might be due to invalid IL or missing references)
			//IL_010b: Unknown result type (might be due to invalid IL or missing references)
			//IL_0117: Unknown result type (might be due to invalid IL or missing references)
			//IL_0123: Expected O, but got Unknown
			//IL_0125: Unknown result type (might be due to invalid IL or missing references)
			//IL_012a: Unknown result type (might be due to invalid IL or missing references)
			//IL_0135: Unknown result type (might be due to invalid IL or missing references)
			//IL_0140: Unknown result type (might be due to invalid IL or missing references)
			//IL_014b: Unknown result type (might be due to invalid IL or missing references)
			//IL_0152: Unknown result type (might be due to invalid IL or missing references)
			//IL_015f: Expected O, but got Unknown
			//IL_0161: Unknown result type (might be due to invalid IL or missing references)
			//IL_0166: Unknown result type (might be due to invalid IL or missing references)
			//IL_0171: Unknown result type (might be due to invalid IL or missing references)
			//IL_017c: Unknown result type (might be due to invalid IL or missing references)
			//IL_0187: Unknown result type (might be due to invalid IL or missing references)
			//IL_018e: Unknown result type (might be due to invalid IL or missing references)
			//IL_01a0: Expected O, but got Unknown
			//IL_01a2: Unknown result type (might be due to invalid IL or missing references)
			//IL_01a7: Unknown result type (might be due to invalid IL or missing references)
			//IL_01b2: Unknown result type (might be due to invalid IL or missing references)
			//IL_01bd: Unknown result type (might be due to invalid IL or missing references)
			//IL_01c8: Unknown result type (might be due to invalid IL or missing references)
			//IL_01cf: Unknown result type (might be due to invalid IL or missing references)
			//IL_01db: Unknown result type (might be due to invalid IL or missing references)
			//IL_01e7: Expected O, but got Unknown
			//IL_01e9: Unknown result type (might be due to invalid IL or missing references)
			//IL_01ee: Unknown result type (might be due to invalid IL or missing references)
			//IL_01f9: Unknown result type (might be due to invalid IL or missing references)
			//IL_0204: Unknown result type (might be due to invalid IL or missing references)
			//IL_020f: Unknown result type (might be due to invalid IL or missing references)
			//IL_0216: Unknown result type (might be due to invalid IL or missing references)
			//IL_0222: Unknown result type (might be due to invalid IL or missing references)
			//IL_022e: Expected O, but got Unknown
			//IL_0294: Unknown result type (might be due to invalid IL or missing references)
			//IL_0299: Unknown result type (might be due to invalid IL or missing references)
			//IL_02a4: Unknown result type (might be due to invalid IL or missing references)
			//IL_02af: Unknown result type (might be due to invalid IL or missing references)
			//IL_02ba: Unknown result type (might be due to invalid IL or missing references)
			//IL_02c1: Unknown result type (might be due to invalid IL or missing references)
			//IL_02ce: Expected O, but got Unknown
			PluginConfigProperty[] array = new PluginConfigProperty[13];
			array[0] = new PluginConfigProperty
			{
			    Key = "look",
			    DisplayName = "Celebration look",
			    Description = "The picture that plays when you are paid. Custom picture uses the file you choose below.",
			    Type = PluginConfigType.Choice,
			    Value = _lookLabel,
			    Options = LookLabels,
			};
			array[1] = new PluginConfigProperty
			{
			    Key = "intro",
			    DisplayName = "Entrance",
			    Description = "How the celebration comes onto the screen.",
			    Type = PluginConfigType.Choice,
			    Value = _introLabel,
			    Options = IntroLabels,
			};
			array[2] = new PluginConfigProperty
			{
			    Key = "outro",
			    DisplayName = "Exit",
			    Description = "How the celebration leaves the screen.",
			    Type = PluginConfigType.Choice,
			    Value = _outroLabel,
			    Options = OutroLabels,
			};
			array[3] = new PluginConfigProperty
			{
			    Key = "length",
			    DisplayName = "Celebration length",
			    Description = "How long the reward animation stays on screen.",
			    Type = PluginConfigType.Choice,
			    Value = _lengthLabel,
			    Options = LengthLabels,
			};
			array[4] = new PluginConfigProperty
			{
			    Key = "dataFolder",
			    DisplayName = "Node data folder",
			    Description = "Folder that contains the node token. Leave blank to find it automatically.",
			    Type = PluginConfigType.String,
			    Value = _dataFolder,
			};
			array[5] = new PluginConfigProperty
			{
			    Key = "celebration",
			    DisplayName = "Reward celebration",
			    Description = "Play the animation when the network accepts your block. Test celebration still plays if this is off.",
			    Type = PluginConfigType.Boolean,
			    Value = _celebration,
			};
			array[6] = new PluginConfigProperty
			{
			    Key = "timeFormat",
			    DisplayName = "Time format",
			    Description = "How the heartbeat, vote, and last-block clocks are written. Every copy uses this style.",
			    Type = PluginConfigType.Choice,
			    Value = _timeFormat,
			    Options = TimeFormats,
			};
			array[7] = new PluginConfigProperty
			{
			    Key = "clockUnit",
			    DisplayName = "CPU clock unit",
			    Description = "Show the highest core clock in MHz, or in GHz such as 4.6 GHz.",
			    Type = PluginConfigType.Choice,
			    Value = _clockUnit,
			    Options = ClockUnits,
			};
			array[8] = ColorSetting("colorSynced", "Synced color", _colorSynced);
			array[9] = ColorSetting("colorSyncing", "Syncing color", _colorSyncing);
			array[10] = ColorSetting("colorStopped", "Stopped color", _colorStopped);
			array[11] = ColorSetting("colorNoAccess", "No access color", _colorNoAccess);
			array[12] = new PluginConfigProperty
			{
			    Key = "picture",
			    DisplayName = "Celebration picture",
			    Description = "Full path to a PNG, JPG, or GIF. Leave blank to use Choose celebration picture.",
			    Type = PluginConfigType.String,
			    Value = _typedPicture,
			};
			return array;
		}
	}

	public AlgorandPlugin()
		: base("algorand-node", "Algorand", "Live block, status, votes, proposals, rewards, and ALGO price from the node on this PC.")
	{
	}//IL_0010: Unknown result type (might be due to invalid IL or missing references)
	//IL_001a: Expected O, but got Unknown
	//IL_002a: Unknown result type (might be due to invalid IL or missing references)
	//IL_0034: Expected O, but got Unknown
	//IL_0044: Unknown result type (might be due to invalid IL or missing references)
	//IL_004e: Expected O, but got Unknown
	//IL_0063: Unknown result type (might be due to invalid IL or missing references)
	//IL_006d: Expected O, but got Unknown
	//IL_007d: Unknown result type (might be due to invalid IL or missing references)
	//IL_0087: Expected O, but got Unknown
	//IL_0097: Unknown result type (might be due to invalid IL or missing references)
	//IL_00a1: Expected O, but got Unknown
	//IL_00b1: Unknown result type (might be due to invalid IL or missing references)
	//IL_00bb: Expected O, but got Unknown
	//IL_00d0: Unknown result type (might be due to invalid IL or missing references)
	//IL_00da: Expected O, but got Unknown
	//IL_00ea: Unknown result type (might be due to invalid IL or missing references)
	//IL_00f4: Expected O, but got Unknown
	//IL_0104: Unknown result type (might be due to invalid IL or missing references)
	//IL_010e: Expected O, but got Unknown
	//IL_011e: Unknown result type (might be due to invalid IL or missing references)
	//IL_0128: Expected O, but got Unknown
	//IL_0138: Unknown result type (might be due to invalid IL or missing references)
	//IL_0142: Expected O, but got Unknown
	//IL_0152: Unknown result type (might be due to invalid IL or missing references)
	//IL_015c: Expected O, but got Unknown
	//IL_016c: Unknown result type (might be due to invalid IL or missing references)
	//IL_0176: Expected O, but got Unknown
	//IL_0186: Unknown result type (might be due to invalid IL or missing references)
	//IL_0190: Expected O, but got Unknown
	//IL_01a0: Unknown result type (might be due to invalid IL or missing references)
	//IL_01aa: Expected O, but got Unknown
	//IL_01ba: Unknown result type (might be due to invalid IL or missing references)
	//IL_01c4: Expected O, but got Unknown
	//IL_01d4: Unknown result type (might be due to invalid IL or missing references)
	//IL_01de: Expected O, but got Unknown
	//IL_01ee: Unknown result type (might be due to invalid IL or missing references)
	//IL_01f8: Expected O, but got Unknown
	//IL_0208: Unknown result type (might be due to invalid IL or missing references)
	//IL_0212: Expected O, but got Unknown
	//IL_0222: Unknown result type (might be due to invalid IL or missing references)
	//IL_022c: Expected O, but got Unknown
	//IL_0241: Unknown result type (might be due to invalid IL or missing references)
	//IL_024b: Expected O, but got Unknown
	//IL_025b: Unknown result type (might be due to invalid IL or missing references)
	//IL_0265: Expected O, but got Unknown
	//IL_0275: Unknown result type (might be due to invalid IL or missing references)
	//IL_027f: Expected O, but got Unknown
	//IL_02eb: Unknown result type (might be due to invalid IL or missing references)
	//IL_02f5: Expected O, but got Unknown
	//IL_0305: Unknown result type (might be due to invalid IL or missing references)
	//IL_030f: Expected O, but got Unknown
	//IL_031f: Unknown result type (might be due to invalid IL or missing references)
	//IL_0329: Expected O, but got Unknown
	//IL_0339: Unknown result type (might be due to invalid IL or missing references)
	//IL_0343: Expected O, but got Unknown
	//IL_0353: Unknown result type (might be due to invalid IL or missing references)
	//IL_035d: Expected O, but got Unknown
	//IL_036d: Unknown result type (might be due to invalid IL or missing references)
	//IL_0377: Expected O, but got Unknown
	//IL_0387: Unknown result type (might be due to invalid IL or missing references)
	//IL_0391: Expected O, but got Unknown
	//IL_03a1: Unknown result type (might be due to invalid IL or missing references)
	//IL_03ab: Expected O, but got Unknown
	//IL_03bb: Unknown result type (might be due to invalid IL or missing references)
	//IL_03c5: Expected O, but got Unknown
	//IL_03d6: Unknown result type (might be due to invalid IL or missing references)
	//IL_03e0: Expected O, but got Unknown
	//IL_03f0: Unknown result type (might be due to invalid IL or missing references)
	//IL_03fa: Expected O, but got Unknown
	//IL_040b: Unknown result type (might be due to invalid IL or missing references)
	//IL_0415: Expected O, but got Unknown
	//IL_0426: Unknown result type (might be due to invalid IL or missing references)
	//IL_0430: Expected O, but got Unknown
	//IL_0441: Unknown result type (might be due to invalid IL or missing references)
	//IL_044b: Expected O, but got Unknown
	//IL_045b: Unknown result type (might be due to invalid IL or missing references)
	//IL_0465: Expected O, but got Unknown
	//IL_047a: Unknown result type (might be due to invalid IL or missing references)
	//IL_0484: Expected O, but got Unknown
	//IL_0494: Unknown result type (might be due to invalid IL or missing references)
	//IL_049e: Expected O, but got Unknown
	//IL_04ae: Unknown result type (might be due to invalid IL or missing references)
	//IL_04b8: Expected O, but got Unknown
	//IL_04cd: Unknown result type (might be due to invalid IL or missing references)
	//IL_04d7: Expected O, but got Unknown
	//IL_04ec: Unknown result type (might be due to invalid IL or missing references)
	//IL_04f6: Expected O, but got Unknown
	//IL_050b: Unknown result type (might be due to invalid IL or missing references)
	//IL_0515: Expected O, but got Unknown
	//IL_052a: Unknown result type (might be due to invalid IL or missing references)
	//IL_0534: Expected O, but got Unknown
	//IL_0549: Unknown result type (might be due to invalid IL or missing references)
	//IL_0553: Expected O, but got Unknown
	//IL_0568: Unknown result type (might be due to invalid IL or missing references)
	//IL_0572: Expected O, but got Unknown
	//IL_0582: Unknown result type (might be due to invalid IL or missing references)
	//IL_058c: Expected O, but got Unknown
	//IL_059c: Unknown result type (might be due to invalid IL or missing references)
	//IL_05a6: Expected O, but got Unknown
	//IL_05b6: Unknown result type (might be due to invalid IL or missing references)
	//IL_05c0: Expected O, but got Unknown
	//IL_05d5: Unknown result type (might be due to invalid IL or missing references)
	//IL_05df: Expected O, but got Unknown
	//IL_05f4: Unknown result type (might be due to invalid IL or missing references)
	//IL_05fe: Expected O, but got Unknown
	//IL_06f6: Unknown result type (might be due to invalid IL or missing references)
	//IL_06fb: Unknown result type (might be due to invalid IL or missing references)
	//IL_070d: Unknown result type (might be due to invalid IL or missing references)
	//IL_0712: Unknown result type (might be due to invalid IL or missing references)
	//IL_0721: Unknown result type (might be due to invalid IL or missing references)
	//IL_0726: Unknown result type (might be due to invalid IL or missing references)
	//IL_0735: Unknown result type (might be due to invalid IL or missing references)
	//IL_073a: Unknown result type (might be due to invalid IL or missing references)
	//IL_0841: Unknown result type (might be due to invalid IL or missing references)
	//IL_0847: Expected O, but got Unknown
	//IL_085d: Unknown result type (might be due to invalid IL or missing references)
	//IL_0863: Expected O, but got Unknown
	//IL_0879: Unknown result type (might be due to invalid IL or missing references)
	//IL_087f: Expected O, but got Unknown
	//IL_0895: Unknown result type (might be due to invalid IL or missing references)
	//IL_089b: Expected O, but got Unknown
	//IL_08b1: Unknown result type (might be due to invalid IL or missing references)
	//IL_08b7: Expected O, but got Unknown
	//IL_08cd: Unknown result type (might be due to invalid IL or missing references)
	//IL_08d3: Expected O, but got Unknown
	//IL_08e9: Unknown result type (might be due to invalid IL or missing references)
	//IL_08ef: Expected O, but got Unknown
	//IL_0905: Unknown result type (might be due to invalid IL or missing references)
	//IL_090b: Expected O, but got Unknown
	//IL_0921: Unknown result type (might be due to invalid IL or missing references)
	//IL_0927: Expected O, but got Unknown
	//IL_093e: Unknown result type (might be due to invalid IL or missing references)
	//IL_0944: Expected O, but got Unknown
	//IL_095b: Unknown result type (might be due to invalid IL or missing references)
	//IL_0961: Expected O, but got Unknown
	//IL_0978: Unknown result type (might be due to invalid IL or missing references)
	//IL_097e: Expected O, but got Unknown
	//IL_0995: Unknown result type (might be due to invalid IL or missing references)
	//IL_099b: Expected O, but got Unknown
	//IL_09b2: Unknown result type (might be due to invalid IL or missing references)
	//IL_09b8: Expected O, but got Unknown


	public void OnImageBuffersReady(IReadOnlyDictionary<string, IPluginImageWriter> writers)
	{
		_rewardWriter = null;
		_chartWriters.Clear();
		foreach (KeyValuePair<string, IPluginImageWriter> writer in writers)
		{
			if (writer.Key == "reward")
			{
				_rewardWriter = writer.Value;
			}
			else
			{
				_chartWriters[writer.Key] = writer.Value;
			}
		}
		_idleDrawn = false;
		_lastChartUtc = DateTime.MinValue;
		DrawFrame();
	}

	public override void Initialize()
	{
	}

	public override void Load(List<IPluginContainer> containers)
	{
		//IL_000b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0011: Expected O, but got Unknown
		//IL_01c1: Unknown result type (might be due to invalid IL or missing references)
		//IL_01c7: Expected O, but got Unknown
		//IL_02a5: Unknown result type (might be due to invalid IL or missing references)
		//IL_02ab: Expected O, but got Unknown
		//IL_0356: Unknown result type (might be due to invalid IL or missing references)
		//IL_035c: Expected O, but got Unknown
		//IL_03b2: Unknown result type (might be due to invalid IL or missing references)
		//IL_03b9: Expected O, but got Unknown
		//IL_03f0: Unknown result type (might be due to invalid IL or missing references)
		//IL_03f7: Expected O, but got Unknown
		//IL_0464: Unknown result type (might be due to invalid IL or missing references)
		//IL_046b: Expected O, but got Unknown
		PluginContainer val = new PluginContainer("node", "Node", false);
		val.Entries.Add((IPluginData)(object)_block);
		val.Entries.Add((IPluginData)(object)_status);
		val.Entries.Add((IPluginData)(object)_mood);
		val.Entries.Add((IPluginData)(object)_stake);
		val.Entries.Add((IPluginData)(object)_stakeUsd);
		val.Entries.Add((IPluginData)(object)_heartbeat);
		val.Entries.Add((IPluginData)(object)_voteAge);
		val.Entries.Add((IPluginData)(object)_voteCoverage);
		val.Entries.Add((IPluginData)(object)_incentive);
		val.Entries.Add((IPluginData)(object)_behind);
		val.Entries.Add((IPluginData)(object)_upgrade);
		val.Entries.Add((IPluginData)(object)_blockTime);
		val.Entries.Add((IPluginData)(object)_price);
		val.Entries.Add((IPluginData)(object)_reward);
		val.Entries.Add((IPluginData)(object)_sinceBlock);
		val.Entries.Add((IPluginData)(object)_keyDays);
		val.Entries.Add((IPluginData)(object)_keyDate);
		val.Entries.Add((IPluginData)(object)_nodeVersion);
		containers.Add((IPluginContainer)(object)val);
		containers.Add((IPluginContainer)(object)Folder("votes", "Votes", _votes));
		containers.Add((IPluginContainer)(object)Folder("proposed", "Blocks proposed", _proposed));
		containers.Add((IPluginContainer)(object)Folder("created", "Blocks created", _created));
		containers.Add((IPluginContainer)(object)Folder("win", "Win rate", _winRate));
		PluginContainer val2 = new PluginContainer("earnings", "Earnings", false);
		val2.Entries.Add((IPluginData)(object)_earnedDay);
		val2.Entries.Add((IPluginData)(object)_earnedWeek);
		val2.Entries.Add((IPluginData)(object)_earnedMonth);
		val2.Entries.Add((IPluginData)(object)_earnedDayUsd);
		val2.Entries.Add((IPluginData)(object)_earnedWeekUsd);
		val2.Entries.Add((IPluginData)(object)_earnedMonthUsd);
		val2.Entries.Add((IPluginData)(object)_earnedQuarterUsd);
		val2.Entries.Add((IPluginData)(object)_earnedYearUsd);
		val2.Entries.Add((IPluginData)(object)_earnedAllUsd);
		val2.Entries.Add((IPluginData)(object)_payoutUsd);
		val2.Entries.Add((IPluginData)(object)_createdAll);
		val2.Entries.Add((IPluginData)(object)_earnedAll);
		containers.Add((IPluginContainer)(object)val2);
		PluginContainer val3 = new PluginContainer("outlook", "Outlook", false);
		val3.Entries.Add((IPluginData)(object)_expectedDay);
		val3.Entries.Add((IPluginData)(object)_expectedWeek);
		val3.Entries.Add((IPluginData)(object)_expectedMonth);
		val3.Entries.Add((IPluginData)(object)_luck);
		val3.Entries.Add((IPluginData)(object)_streak);
		val3.Entries.Add((IPluginData)(object)_noBlock);
		val3.Entries.Add((IPluginData)(object)_blockGap);
		val3.Entries.Add((IPluginData)(object)_nextBlock);
		val3.Entries.Add((IPluginData)(object)_hourChance);
		containers.Add((IPluginContainer)(object)val3);
		PluginContainer val4 = new PluginContainer("apy", "Estimated APY", false);
		val4.Entries.Add((IPluginData)(object)_apyWeek);
		val4.Entries.Add((IPluginData)(object)_apyMonth);
		val4.Entries.Add((IPluginData)(object)_apyQuarter);
		val4.Entries.Add((IPluginData)(object)_apyYear);
		containers.Add((IPluginContainer)(object)val4);
		PluginContainer val5 = new PluginContainer("network", "Network", false);
		val5.Entries.Add((IPluginData)(object)_onlineStake);
		val5.Entries.Add((IPluginData)(object)_share);
		containers.Add((IPluginContainer)(object)val5);
		PluginContainer val6 = new PluginContainer("price", "Price", false);
		val6.Entries.Add((IPluginData)(object)_changeHour);
		val6.Entries.Add((IPluginData)(object)_changeDay);
		val6.Entries.Add((IPluginData)(object)_changeWeek);
		val6.Entries.Add((IPluginData)(object)_changeMonth);
		val6.Entries.Add((IPluginData)(object)_changeYear);
		containers.Add((IPluginContainer)(object)val6);
		PluginContainer val7 = new PluginContainer("computer", "Computer", false);
		val7.Entries.Add((IPluginData)(object)_cpuClock);
		val7.Entries.Add((IPluginData)(object)_diskUsed);
		val7.Entries.Add((IPluginData)(object)_diskFree);
		containers.Add((IPluginContainer)(object)val7);
		if (_stats.HasReward)
		{
			_reward.Value = AlgoFormat.Reward(_stats.LastRewardMicro);
		}
		_picture.Load(ActivePicture());
	}

	public void ApplyConfig(string key, object? value)
	{
		if (key == null)
		{
			return;
		}
		switch (key.Length)
		{
		case 5:
			switch (key[0])
			{
			case 'i':
				if (key == "intro" && value is string text6 && IntroLabels.Contains(text6))
				{
					_introLabel = text6;
				}
				break;
			case 'o':
				if (key == "outro" && value is string text5 && OutroLabels.Contains(text5))
				{
					_outroLabel = text5;
				}
				break;
			}
			break;
		case 10:
			switch (key[0])
			{
			case 'd':
				if (key == "dataFolder")
				{
					_dataFolder = (value as string) ?? "";
				}
				break;
			case 't':
				if (key == "timeFormat" && value is string text3 && TimeFormats.Contains(text3))
				{
					_timeFormat = text3;
				}
				break;
			}
			break;
		case 11:
			switch (key[1])
			{
			case 'e':
				if (key == "celebration")
				{
					_celebration = ((value is bool flag) ? flag : Convert.ToBoolean(value));
				}
				break;
			case 'o':
				if (key == "colorSynced")
				{
					ApplyColor(value as string, "green", ref _colorSynced, ref _syncedColor);
				}
				break;
			}
			break;
		case 12:
			switch (key[6])
			{
			case 'y':
				if (key == "colorSyncing")
				{
					ApplyColor(value as string, "yellow", ref _colorSyncing, ref _syncingColor);
				}
				break;
			case 't':
				if (key == "colorStopped")
				{
					ApplyColor(value as string, "red", ref _colorStopped, ref _stoppedColor);
				}
				break;
			}
			break;
		case 4:
			if (key == "look" && value is string text && LookLabels.Contains(text))
			{
				_lookLabel = text;
				_look = LookFrom(text);
			}
			break;
		case 7:
			if (key == "picture")
			{
				_typedPicture = (value as string) ?? "";
				_picture.Load(ActivePicture());
			}
			break;
		case 6:
			if (key == "length" && value is string text4 && LengthLabels.Contains(text4))
			{
				_lengthLabel = text4;
			}
			break;
		case 9:
			if (key == "clockUnit" && value is string text2 && ClockUnits.Contains(text2))
			{
				_clockUnit = text2;
				if (_cpuMhz > 0f)
				{
					_cpuClock.Value = FormatClock(_cpuMhz);
				}
			}
			break;
		case 13:
			if (key == "colorNoAccess")
			{
				ApplyColor(value as string, "red", ref _colorNoAccess, ref _noAccessColor);
			}
			break;
		case 8:
			break;
		}
	}

	private static PluginConfigProperty ColorSetting(string key, string name, string value)
	{
		return new PluginConfigProperty
		{
			Key = key,
			DisplayName = name,
			Description = "Color for this status. A name such as green, yellow, red, orange, white, teal, gold, or blue, or a code such as #33CC66.",
			Type = PluginConfigType.String,
			Value = value,
		};
	}

	private static void ApplyColor(string? text, string fallback, ref string stored, ref SKColor color)
	{
		//IL_0021: Unknown result type (might be due to invalid IL or missing references)
		//IL_0022: Unknown result type (might be due to invalid IL or missing references)
		string text2 = (string.IsNullOrWhiteSpace(text) ? fallback : text.Trim());
		if (StatusArt.TryParse(text2, out var color2))
		{
			stored = text2;
			color = color2;
		}
	}

	public override async Task UpdateAsync(CancellationToken cancellationToken)
	{
		using CancellationTokenSource linked = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, _lifetime.Token);
		EnsureScan();
		if (DateTime.UtcNow - _lastPollUtc >= TimeSpan.FromSeconds(2.0))
		{
			float num = CpuClock.HighestMhz();
			if (num > 0f)
			{
				_cpuMhz = num;
				_cpuClock.Value = FormatClock(num);
			}
			await PollAsync(linked.Token);
			_lastPollUtc = DateTime.UtcNow;
		}
		if (DateTime.UtcNow - _lastRefreshUtc >= TimeSpan.FromSeconds(1.0))
		{
			RefreshCounts();
			RefreshClocks();
			RefreshInsights();
			_price.Value = _priceText;
			RefreshPriceChanges();
			_lastRefreshUtc = DateTime.UtcNow;
		}
		DrawFrame();
		if (DateTime.UtcNow - _lastSaveUtc >= TimeSpan.FromSeconds(20.0))
		{
			_stats.Save();
			_lastSaveUtc = DateTime.UtcNow;
		}
	}

	public override void Update()
	{
		throw new NotSupportedException();
	}

	public override void Close()
	{
		_lifetime.Cancel();
		try
		{
			Task.WaitAll(new Task[5] { _scanTask, _priceTask, _historyTask, _versionTask, _diskTask }.OfType<Task>().ToArray(), TimeSpan.FromSeconds(2.0));
		}
		catch
		{
		}
		try
		{
			_stats.Save();
		}
		catch
		{
		}
		_painter.Dispose();
		_picture.Dispose();
		_prices.Dispose();
		_proposals.Dispose();
		CpuClock.Close();
		_node.Dispose();
		_lifetime.Dispose();
		SnapshotFeed.WriteClosed();
	}

	private void PublishSnapshot(NodeSnapshot? snapshot)
	{
		long lastVote = 0L;
		var keys = new List<SnapshotKey>();
		if (snapshot != null)
		{
			foreach (PartKey key in snapshot.Keys)
			{
				if (key.LastVote > lastVote)
					lastVote = key.LastVote;
				keys.Add(new SnapshotKey
				{
					Address = key.Address,
					FirstValid = key.FirstValid,
					LastValid = key.LastValid,
					LastVote = key.LastVote,
				});
			}
		}
		SnapshotFeed.Write(new SnapshotPayload
		{
			UpdatedUnixMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds(),
			PluginVersion = "1.9.21",
			Open = true,
			HealthOk = snapshot?.HealthOk ?? false,
			Ready = snapshot?.Ready ?? false,
			CatchingUp = snapshot?.CatchingUp ?? false,
			NodeSettled = _nodeSettled,
			Status = _status.Value ?? "Stopped",
			LastRound = snapshot?.LastRound ?? _statusRound,
			CatchupNs = snapshot?.CatchupNs ?? _catchupNs,
			LastHeartbeat = snapshot?.LastHeartbeat ?? 0L,
			LastVote = lastVote,
			StakeMicro = snapshot?.StakeMicro ?? _stakeMicro,
			StakeKnown = snapshot?.StakeKnown ?? _stakeKnown,
			IncentiveEligible = snapshot?.IncentiveEligible ?? _eligible,
			NextVersionRound = snapshot?.NextVersionRound ?? _nextRound,
			NextVersionSupported = snapshot?.NextVersionSupported ?? _nextSupported,
			NextVersion = snapshot?.NextVersion ?? _nextVersion ?? "",
			OnlineMicro = snapshot?.OnlineMicro ?? _onlineMicro,
			SupplyKnown = snapshot?.SupplyKnown ?? _supplyKnown,
			KeyDays = _keyDays.Value,
			KeyDate = _keyDate.Value ?? "—",
			Keys = keys,
		});
	}

	private void EnsureScan()
	{
		if (_scanTask == null)
		{
			string dataDir = NodeClient.FindDataDirectory(_dataFolder);
			_activeDataDir = dataDir;
			_priceTask = Task.Run(() => RefreshPriceAsync(_lifetime.Token), CancellationToken.None);
			_historyTask = Task.Run(() => FillCreatedAsync(_lifetime.Token), CancellationToken.None);
			_versionTask = Task.Run(() => WatchVersionAsync(dataDir, _lifetime.Token), CancellationToken.None);
			_diskTask = Task.Run(() => WatchDiskAsync(dataDir, _lifetime.Token), CancellationToken.None);
			_scanDone = true;
			_scanTask = Task.CompletedTask;
		}
	}

	private async Task FillCreatedAsync(CancellationToken cancellationToken)
	{
		while (!cancellationToken.IsCancellationRequested)
		{
			bool ok;
			try
			{
				string[] addresses = _addresses;
				if (addresses.Length == 0)
				{
					await Task.Delay(TimeSpan.FromSeconds(3.0), cancellationToken);
					continue;
				}
				DateTimeOffset after = ((_stats.NetworkFilled && _stats.LastCreatedUnix > 0) ? DateTimeOffset.FromUnixTimeSeconds(_stats.LastCreatedUnix).AddHours(-6.0) : DateTimeOffset.UtcNow.AddDays(-400.0));
				List<FoundBlock> found = new List<FoundBlock>();
				ok = true;
				string[] array = addresses;
				foreach (string address in array)
				{
					List<FoundBlock> list = await _proposals.SinceAsync(address, after, cancellationToken);
					if (list == null)
					{
						ok = false;
						break;
					}
					found.AddRange(list);
				}
				if (ok)
				{
					_stats.RememberCreated(found);
					_stats.Save();
				}
			}
			catch (OperationCanceledException)
			{
				break;
			}
			catch
			{
				ok = false;
			}
			try
			{
				await Task.Delay(ok ? TimeSpan.FromMinutes(10.0) : TimeSpan.FromMinutes(2.0), cancellationToken);
			}
			catch (OperationCanceledException)
			{
				break;
			}
		}
	}

	private void RememberLogEvent(DateTimeOffset when, int votes, int proposals, long proposalRound)
	{
		_stats.Add(when, votes, proposals, 0, 0L);
		if (proposalRound <= 0)
		{
			return;
		}
		lock (_proposalGate)
		{
			_proposedRounds.Add(proposalRound);
		}
	}

	private async Task PollAsync(CancellationToken cancellationToken)
	{
		string dataDir = (_activeDataDir = NodeClient.FindDataDirectory(_dataFolder));
		bool serviceRunning = (_algodRunning = NodeClient.ServiceIsRunning());
		_pollSeen = true;
		NodeSnapshot snapshot = null;
		try
		{
			snapshot = await _node.ReadAsync(dataDir, cancellationToken);
		}
		catch
		{
			snapshot = null;
		}
		if (snapshot == null || !snapshot.HealthOk)
		{
			_nodeSettled = false;
			_logLive = false;
			if (serviceRunning && snapshot == null && NodeClient.TokenBlocked(dataDir))
			{
				_status.Value = "No access";
			}
			else
			{
				_status.Value = (serviceRunning ? "Syncing" : "Stopped");
			}
			PublishSnapshot(null);
			return;
		}
		_nodeSettled = snapshot.Ready && !snapshot.CatchingUp;
		if (!_nodeSettled)
		{
			_logLive = false;
		}
		_status.Value = (_nodeSettled ? "Synced" : "Syncing");
		if (snapshot.LastRound > 0)
		{
			_block.Value = snapshot.LastRound.ToString();
		}
		if (snapshot.StakeKnown)
		{
			_stakeKnown = true;
			_stakeMicro = snapshot.StakeMicro;
			_stake.Value = (float)Math.Round((decimal)snapshot.StakeMicro / 1000000m, 0, MidpointRounding.AwayFromZero);
		}
		_statusKnown = true;
		_statusRound = snapshot.LastRound;
		_catchupNs = snapshot.CatchupNs;
		_eligible = snapshot.IncentiveEligible;
		_nextRound = snapshot.NextVersionRound;
		_nextSupported = snapshot.NextVersionSupported;
		_nextVersion = snapshot.NextVersion;
		if (snapshot.SupplyKnown)
		{
			_supplyKnown = true;
			_onlineMicro = snapshot.OnlineMicro;
		}
		_keys = snapshot.Keys.ToList();
		_addresses = (from key in _keys
			select key.Address into address
			where address.Length > 0
			select address).Distinct().ToArray();
		UpdateKeyDays(snapshot.LastRound);
		NoteRoundPace(snapshot.LastRound);
		_heartbeatClock.Note(snapshot.LastHeartbeat, snapshot.LastRound, _roundSeconds);
		long num = 0L;
		foreach (PartKey key in snapshot.Keys)
		{
			if (key.LastVote > num)
			{
				num = key.LastVote;
			}
		}
		_voteClock.Note(num, snapshot.LastRound, _roundSeconds);
		NoteVoteCoverage(snapshot.LastRound, num);
		if (_scanDone && _nodeSettled)
		{
			TailLog(dataDir, cancellationToken);
		}
		PublishSnapshot(snapshot);
		if (_seenRound == 0L)
		{
			_seenRound = snapshot.LastRound;
		}
		else
		{
			if (snapshot.LastRound <= _seenRound)
			{
				return;
			}
			if (snapshot.CatchingUp)
			{
				_seenRound = snapshot.LastRound;
				return;
			}
			List<long> list;
			lock (_proposalGate)
			{
				list = _proposedRounds.Where((long round) => round <= snapshot.LastRound && round >= snapshot.LastRound - 30).ToList();
				_proposedRounds.RemoveWhere((long round) => round < snapshot.LastRound - 30);
			}
			foreach (long round2 in list)
			{
				BlockReward? blockReward;
				try
				{
					blockReward = await _node.ReadBlockAsync(dataDir, round2, cancellationToken);
				}
				catch
				{
					continue;
				}
				if (blockReward.HasValue)
				{
					lock (_proposalGate)
					{
						_proposedRounds.Remove(round2);
					}
					if (blockReward.Value.Proposer != null && IsOurs(blockReward.Value.Proposer) && _stats.NoteCreated(round2, DateTimeOffset.UtcNow, blockReward.Value.PayoutMicro))
					{
						_reward.Value = AlgoFormat.Reward(blockReward.Value.PayoutMicro);
						StartFanfare(blockReward.Value.PayoutMicro, force: false);
					}
				}
			}
			_seenRound = snapshot.LastRound;
		}
	}

	private void TailLog(string dataDir, CancellationToken cancellationToken)
	{
		if (_nodeSettled)
		{
			string text = Path.Combine(dataDir, "node.log");
			long num = (File.Exists(text) ? new FileInfo(text).Length : 0);
			long num2 = (_logLive ? _stats.LogPosition : (-1));
			long start = ((num2 >= 0 && num2 <= num && num - num2 <= 4194304) ? num2 : ((num > 4194304) ? (num - 4194304) : 0));
			long num3 = LogReader.Consume(text, start, RememberLogEvent, cancellationToken);
			if (num3 >= 0)
			{
				_stats.SetLogPosition(num3);
			}
			_logLive = true;
		}
	}

	private void UpdateKeyDays(long round)
	{
		PartKey? partKey = null;
		foreach (PartKey key in _keys)
		{
			if (round >= key.FirstValid && round <= key.LastValid && (!partKey.HasValue || key.LastValid > partKey.Value.LastValid))
			{
				partKey = key;
			}
		}
		if (!partKey.HasValue || _roundSeconds <= 0.0)
		{
			_keyDays.Value = 0f;
			_keyDate.Value = "—";
			return;
		}
		long num = partKey.Value.LastValid - round;
		if (num < 0)
		{
			_keyDays.Value = 0f;
			_keyDate.Value = "Expired";
		}
		else
		{
			double num2 = (double)num * _roundSeconds / 86400.0;
			_keyDays.Value = (float)Math.Floor(num2);
			_keyDate.Value = ((num2 <= 14.0) ? "Soon" : KeyDateText(num2));
		}
	}

	private void NoteRoundPace(long round)
	{
		DateTime utcNow = DateTime.UtcNow;
		if (_roundSample > 0 && round > _roundSample)
		{
			double num = (utcNow - _roundSampleUtc).TotalSeconds / (double)(round - _roundSample);
			if (num > 0.5 && num < 10.0)
			{
				_roundSeconds = num;
				_paceKnown = true;
			}
		}
		_roundSample = round;
		_roundSampleUtc = utcNow;
	}

	private string FormatClock(float mhz)
	{
		if (_clockUnit == "GHz")
		{
			return (mhz / 1000f).ToString("0.0", CultureInfo.InvariantCulture) + " GHz";
		}
		return mhz.ToString("0", CultureInfo.InvariantCulture) + " MHz";
	}

	private void RefreshClocks()
	{
		_heartbeat.Value = _heartbeatClock.Text(_timeFormat);
		_voteAge.Value = _voteClock.Text(_timeFormat);
		_blockTime.Value = (_paceKnown ? (_roundSeconds.ToString("0.0", CultureInfo.InvariantCulture) + " s") : "—");
		long lastCreatedUnix = _stats.LastCreatedUnix;
		_sinceBlock.Value = ((lastCreatedUnix > 0) ? AlgoFormat.Age(DateTimeOffset.UtcNow - DateTimeOffset.FromUnixTimeSeconds(lastCreatedUnix), _timeFormat) : "—");
		_nextBlock.Value = NextBlockText(lastCreatedUnix);
	}

	private void RefreshInsights()
	{
		DateTimeOffset utcNow = DateTimeOffset.UtcNow;
		decimal priceUsd;
		lock (_priceGate)
		{
			priceUsd = _priceUsd;
		}
		_stakeUsd.Value = ((_stakeKnown && priceUsd > 0m) ? AlgoFormat.WholeDollars((decimal)_stakeMicro / 1000000m * priceUsd) : "—");
		PluginText incentive = _incentive;
		bool? eligible = _eligible;
		string value = ((!eligible.HasValue) ? "—" : ((!eligible.GetValueOrDefault()) ? "No" : "Yes"));
		incentive.Value = value;
		_behind.Value = (_statusKnown ? AlgoFormat.Behind(_catchupNs / 1000000000) : "—");
		_upgrade.Value = (_statusKnown ? AlgoFormat.Upgrade(_statusRound, _nextRound, _nextSupported, _roundSeconds, _nextVersion) : "—");
		_onlineStake.Value = (_supplyKnown ? AlgoFormat.OnlineStake(_onlineMicro) : "—");
		_share.Value = ((_supplyKnown && _stakeKnown && _onlineMicro > 0) ? AlgoFormat.Share((decimal)_stakeMicro / (decimal)_onlineMicro * 100m) : "—");
		ShowEarned(_earnedDay, _earnedDayUsd, TimeSpan.FromHours(24.0), priceUsd);
		ShowEarned(_earnedWeek, _earnedWeekUsd, TimeSpan.FromDays(7.0), priceUsd);
		ShowEarned(_earnedMonth, _earnedMonthUsd, TimeSpan.FromDays(30.0), priceUsd);
		_payoutUsd.Value = PayoutDollars(priceUsd);
		for (int i = 0; i < Periods.Length; i++)
		{
			int num = _stats.Count(Periods[i].Period, utcNow, CountKind.Proposals);
			int num2 = _stats.Count(Periods[i].Period, utcNow, CountKind.Created);
			_winRate[i].Value = ((num <= 0) ? 0f : ((float)num2 * 100f / (float)num));
		}
		_expectedDay.Value = ExpectedValue(TimeSpan.FromHours(24.0));
		_expectedWeek.Value = ExpectedValue(TimeSpan.FromDays(7.0));
		_expectedMonth.Value = ExpectedValue(TimeSpan.FromDays(30.0));
		_luck.Value = LuckText(utcNow);
		_noBlock.Value = NoBlockValue();
		_blockGap.Value = BlockGapText();
		_hourChance.Value = HourChanceValue();
		_voteCoverage.Value = VoteCoverageValue();
		_nodeVersion.Value = _versionText;
		if (_diskUsedBytes >= 0)
		{
			_diskUsed.Value = (float)_diskUsedBytes / 1.0737418E+09f;
		}
		if (_diskFreeBytes >= 0)
		{
			_diskFree.Value = (float)_diskFreeBytes / 1.0737418E+09f;
		}
		ShowLifetime();
		ShowDollarTotal(_earnedQuarterUsd, TimeSpan.FromDays(90.0), priceUsd);
		ShowDollarTotal(_earnedYearUsd, TimeSpan.FromDays(365.0), priceUsd);
		ShowDollarTotal(_earnedAllUsd, null, priceUsd);
		_apyWeek.Value = ApyValue(TimeSpan.FromDays(7.0));
		_apyMonth.Value = ApyValue(TimeSpan.FromDays(30.0));
		_apyQuarter.Value = ApyValue(TimeSpan.FromDays(90.0));
		_apyYear.Value = ApyValue(TimeSpan.FromDays(365.0));
		_streak.Value = _stats.PayoutStreak(utcNow);
		_mood.Value = MoodText(utcNow);
	}

	private void ShowEarned(PluginText algoText, PluginText dollarText, TimeSpan window, decimal price)
	{
		long num = _stats.SumReward(window, DateTimeOffset.UtcNow);
		algoText.Value = AlgoFormat.Reward(num);
		dollarText.Value = ((price > 0m) ? AlgoFormat.Dollars((decimal)num / 1000000m * price) : "—");
	}

	private string PayoutDollars(decimal currentPrice)
	{
		if (!_stats.HasReward || _stats.LastRewardMicro <= 0)
		{
			return "—";
		}
		decimal num = currentPrice;
		if (_stats.LastCreatedUnix > 0)
		{
			num = _prices.PriceAt(DateTimeOffset.FromUnixTimeSeconds(_stats.LastCreatedUnix)).GetValueOrDefault(currentPrice);
		}
		if (num <= 0m)
		{
			return "—";
		}
		return AlgoFormat.Dollars((decimal)_stats.LastRewardMicro / 1000000m * num);
	}

	private float ExpectedValue(TimeSpan window)
	{
		if (!TryExpected(window, out var expected))
		{
			return 0f;
		}
		return (float)expected;
	}

	private string LuckText(DateTimeOffset now)
	{
		if (!TryExpected(TimeSpan.FromHours(24.0), out var expected))
		{
			_luckKnown = false;
			_luckDelta = 0.0;
			return "—";
		}
		int num = _stats.Count(Period.Day, now, CountKind.Created);
		_luckKnown = true;
		_luckDelta = (double)num - expected;
		return AlgoFormat.Luck(_luckDelta);
	}

	private string MoodText(DateTimeOffset now)
	{
		if (_status.Value == "Stopped")
		{
			return "Offline";
		}
		if (_status.Value == "Syncing" || (_statusKnown && _catchupNs > 30000000000L))
		{
			return "Catching up";
		}
		if (UpgradeSoon())
		{
			return "Upgrade soon";
		}
		if (_stats.HistoryLength(now) < TimeSpan.FromHours(6.0))
		{
			return "Calm";
		}
		if (_stats.Count(TimeSpan.FromHours(6.0), now, CountKind.Votes) == 0)
		{
			return "Quiet";
		}
		int num = _stats.Count(Period.Hour, now, CountKind.Votes);
		double num2 = (double)_stats.Count(Period.Day, now, CountKind.Votes) / 24.0;
		if (num >= 3 && (double)num >= num2 * 2.0)
		{
			return "Busy";
		}
		return "Calm";
	}

	private bool UpgradeSoon()
	{
		if (!_statusKnown || _nextRound <= _statusRound || _roundSeconds <= 0.0)
		{
			return false;
		}
		if (!((double)(_nextRound - _statusRound) * _roundSeconds / 86400.0 < 7.0))
		{
			return !_nextSupported;
		}
		return true;
	}

	private float NoBlockValue()
	{
		if (!_supplyKnown || !_stakeKnown || _onlineMicro <= _stakeMicro || _stakeMicro <= 0 || _statusRound <= 0)
		{
			return 0f;
		}
		long lastCreatedRound = _stats.LastCreatedRound;
		if (lastCreatedRound <= 0 || lastCreatedRound > _statusRound)
		{
			return 0f;
		}
		double num = (double)_stakeMicro / (double)_onlineMicro;
		if (num <= 0.0 || num >= 1.0)
		{
			return 0f;
		}
		double num2 = Math.Exp((double)(_statusRound - lastCreatedRound) * Math.Log(1.0 - num)) * 100.0;
		if (double.IsNaN(num2) || double.IsInfinity(num2))
		{
			return 0f;
		}
		return (float)Math.Clamp(num2, 0.0, 100.0);
	}

	private string NextBlockText(long createdUnix)
	{
		if (createdUnix <= 0 || !_paceKnown || !_supplyKnown || !_stakeKnown || _onlineMicro <= 0 || _stakeMicro <= 0 || _roundSeconds <= 0.0)
		{
			return "—";
		}
		double num = (double)_onlineMicro / (double)_stakeMicro * _roundSeconds;
		double num2 = (DateTimeOffset.UtcNow - DateTimeOffset.FromUnixTimeSeconds(createdUnix)).TotalSeconds;
		if (double.IsNaN(num) || double.IsInfinity(num) || num <= 0.0)
		{
			return "—";
		}
		if (num2 < 0.0)
		{
			num2 = 0.0;
		}
		double num3 = num - num2;
		if (num3 >= 0.0)
		{
			return AlgoFormat.Age(TimeSpan.FromSeconds(num3), _timeFormat);
		}
		return AlgoFormat.Age(TimeSpan.FromSeconds(0.0 - num3), _timeFormat) + " overdue";
	}

	private float HourChanceValue()
	{
		if (!_paceKnown || !_supplyKnown || !_stakeKnown || _onlineMicro <= _stakeMicro || _stakeMicro <= 0 || _roundSeconds <= 0.0)
		{
			return 0f;
		}
		double num = (double)_stakeMicro / (double)_onlineMicro;
		if (num <= 0.0 || num >= 1.0)
		{
			return 0f;
		}
		double num2 = Math.Exp(3600.0 / _roundSeconds * Math.Log(1.0 - num));
		if (double.IsNaN(num2) || double.IsInfinity(num2))
		{
			return 0f;
		}
		return (float)Math.Clamp((1.0 - num2) * 100.0, 0.0, 100.0);
	}

	private void NoteVoteCoverage(long round, long lastVote)
	{
		if (round > 0 && lastVote > 0 && round != _voteMarkRound)
		{
			_voteMarkRound = round;
			_voteMarks.Enqueue(new VoteMark(round, lastVote, DateTime.UtcNow));
			DateTime dateTime = DateTime.UtcNow.AddMinutes(-15.0);
			while (_voteMarks.Count > 2 && _voteMarks.Peek().Utc < dateTime)
			{
				_voteMarks.Dequeue();
			}
		}
	}

	private float VoteCoverageValue()
	{
		if (_voteMarks.Count < 2)
		{
			return 0f;
		}
		VoteMark voteMark = _voteMarks.Peek();
		VoteMark voteMark2 = voteMark;
		foreach (VoteMark voteMark3 in _voteMarks)
		{
			voteMark2 = voteMark3;
		}
		if ((DateTime.UtcNow - voteMark2.Utc).TotalMinutes > 3.0)
		{
			return 0f;
		}
		long num = voteMark2.Round - voteMark.Round;
		if (num < 20)
		{
			return 0f;
		}
		long num2 = voteMark2.LastVote - voteMark.LastVote;
		if (num2 < 0)
		{
			num2 = 0L;
		}
		return (float)Math.Clamp((double)num2 * 100.0 / (double)num, 0.0, 100.0);
	}

	private static string KeyDateText(double daysAhead)
	{
		DateTime dateTime = DateTime.Now.AddDays(daysAhead);
		string text = ((dateTime.Year == DateTime.Now.Year) ? "MMM d" : "MMM d, yyyy");
		return dateTime.ToString(text, CultureInfo.InvariantCulture);
	}

	private void ShowLifetime()
	{
		LifetimeTotal lifetimeTotal = _stats.AllTime();
		_createdAll.Value = lifetimeTotal.Blocks;
		_earnedAll.Value = ((lifetimeTotal.Blocks == 0) ? "—" : AlgoFormat.Reward(lifetimeTotal.RewardMicro));
	}

	private void ShowDollarTotal(PluginText target, TimeSpan? window, decimal price)
	{
		if (price <= 0m || !_stats.NetworkFilled)
		{
			target.Value = "—";
			return;
		}
		long num;
		if (window.HasValue)
		{
			TimeSpan valueOrDefault = window.GetValueOrDefault();
			num = _stats.SumReward(valueOrDefault, DateTimeOffset.UtcNow);
		}
		else
		{
			LifetimeTotal lifetimeTotal = _stats.AllTime();
			if (lifetimeTotal.Blocks == 0)
			{
				target.Value = "—";
				return;
			}
			num = lifetimeTotal.RewardMicro;
		}
		target.Value = AlgoFormat.Dollars((decimal)num / 1000000m * price);
	}

	private string BlockGapText()
	{
		if (!_paceKnown || !_supplyKnown || !_stakeKnown || _onlineMicro <= 0 || _stakeMicro <= 0 || _roundSeconds <= 0.0)
		{
			return "—";
		}
		return AlgoFormat.Gap((double)_onlineMicro / (double)_stakeMicro * _roundSeconds);
	}

	private float ApyValue(TimeSpan window)
	{
		if (!_stakeKnown || _stakeMicro <= 0 || !_stats.NetworkFilled)
		{
			return 0f;
		}
		return (float)((double)_stats.SumReward(window, DateTimeOffset.UtcNow) / (double)_stakeMicro * (365.0 / window.TotalDays) * 100.0);
	}

	private bool TryExpected(TimeSpan window, out double expected)
	{
		expected = 0.0;
		if (!_paceKnown || !_supplyKnown || !_stakeKnown || _onlineMicro <= 0 || _roundSeconds <= 0.0)
		{
			return false;
		}
		double num = 1.0;
		if (!_stats.NetworkFilled)
		{
			TimeSpan timeSpan = _stats.HistoryLength(DateTimeOffset.UtcNow);
			if (timeSpan < TimeSpan.FromMinutes(30.0))
			{
				return false;
			}
			num = Math.Min(1.0, timeSpan.TotalSeconds / window.TotalSeconds);
		}
		double num2 = (double)_stakeMicro / (double)_onlineMicro;
		expected = num2 * (window.TotalSeconds / _roundSeconds) * num;
		return true;
	}

	private bool IsOurs(string proposer)
	{
		foreach (PartKey key in _keys)
		{
			if (string.Equals(key.Address, proposer, StringComparison.Ordinal))
			{
				return true;
			}
		}
		return false;
	}

	[PluginAction("Choose celebration picture")]
	public void ChooseCelebrationPicture()
	{
		string text = PicturePicker.Choose();
		if (!string.IsNullOrWhiteSpace(text))
		{
			CelebrationFile.Save(text);
			_chosenPicture = text;
			_picture.Load(ActivePicture());
			_lookLabel = "Custom picture";
			_look = CelebrationLook.Custom;
		}
	}

	[PluginAction("Clear celebration picture")]
	public void ClearCelebrationPicture()
	{
		CelebrationFile.Clear();
		_chosenPicture = "";
		_typedPicture = "";
		_picture.Load(ActivePicture());
	}

	[PluginAction("Test celebration")]
	public void TestCelebration()
	{
		long payoutMicro = ((_stats.HasReward && _stats.LastRewardMicro > 0) ? _stats.LastRewardMicro : 8097000);
		StartFanfare(payoutMicro, force: true);
	}

	private void StartFanfare(long payoutMicro, bool force)
	{
		if (_celebration || force)
		{
			string lengthLabel = _lengthLabel;
			double num = ((lengthLabel == "Short") ? 2.4 : ((!(lengthLabel == "Long")) ? 4.2 : 7.0));
			double num2 = num;
			_fanfareAlgo = (double)payoutMicro / 1000000.0;
			_fanfareSeconds = ((payoutMicro > 0) ? num2 : Math.Max(1.6, num2 * 0.45));
			_fanfareStartUtc = DateTime.UtcNow;
			_idleDrawn = false;
			_fanfare = ((payoutMicro > 0) ? FanfareKind.Reward : FanfareKind.Created);
		}
	}

	private void RefreshCounts()
	{
		DateTimeOffset utcNow = DateTimeOffset.UtcNow;
		for (int i = 0; i < Periods.Length; i++)
		{
			Period item = Periods[i].Period;
			_votes[i].Value = _stats.Count(item, utcNow, CountKind.Votes);
			_proposed[i].Value = _stats.Count(item, utcNow, CountKind.Proposals);
			_created[i].Value = _stats.Count(item, utcNow, CountKind.Created);
		}
	}

	private async Task WatchVersionAsync(string dataDir, CancellationToken cancellationToken)
	{
		while (!cancellationToken.IsCancellationRequested)
		{
			NodeBuild? local = null;
			NodeBuild? latest = null;
			try
			{
				if (!LeaveTheDiskAlone())
				{
					local = await _node.ReadBuildAsync(dataDir, cancellationToken);
				}
				latest = await _node.ReadLatestReleaseAsync(cancellationToken);
			}
			catch (OperationCanceledException)
			{
				break;
			}
			catch
			{
				local = null;
			}
			if (local.HasValue)
			{
				NodeBuild valueOrDefault = local.GetValueOrDefault();
				if (latest.HasValue)
				{
					NodeBuild valueOrDefault2 = latest.GetValueOrDefault();
					_versionText = (valueOrDefault2.IsNewerThan(valueOrDefault) ? (valueOrDefault.Text + " · " + valueOrDefault2.Text + " out") : valueOrDefault.Text);
				}
				else if (_versionText == "—")
				{
					_versionText = valueOrDefault.Text;
				}
			}
			try
			{
				await Task.Delay((!local.HasValue || !latest.HasValue) ? TimeSpan.FromMinutes(30.0) : TimeSpan.FromHours(12.0), cancellationToken);
			}
			catch (OperationCanceledException)
			{
				break;
			}
		}
	}

	private bool LeaveTheDiskAlone()
	{
		if (!_pollSeen)
		{
			return true;
		}
		if (!_algodRunning)
		{
			return false;
		}
		return !_nodeSettled;
	}

	private async Task WatchDiskAsync(string dataDir, CancellationToken cancellationToken)
	{
		string dataDir2 = dataDir;
		DateTime usedAt = DateTime.MinValue;
		while (!cancellationToken.IsCancellationRequested)
		{
			bool skipped = false;
			try
			{
				string pathRoot = Path.GetPathRoot(Path.GetFullPath(dataDir2));
				if (!string.IsNullOrEmpty(pathRoot))
				{
					_diskFreeBytes = new DriveInfo(pathRoot).AvailableFreeSpace;
				}
				if (LeaveTheDiskAlone())
				{
					skipped = true;
				}
				else if (Directory.Exists(dataDir2) && DateTime.UtcNow - usedAt >= TimeSpan.FromHours(6.0))
				{
					long? num = await Task.Run(() => MeasureFolder(dataDir2, cancellationToken), cancellationToken);
					if (num.HasValue)
					{
						long valueOrDefault = num.GetValueOrDefault();
						_diskUsedBytes = valueOrDefault;
						usedAt = DateTime.UtcNow;
					}
					else
					{
						skipped = true;
					}
				}
			}
			catch (OperationCanceledException)
			{
				break;
			}
			catch
			{
			}
			try
			{
				await Task.Delay(skipped ? TimeSpan.FromMinutes(1.0) : TimeSpan.FromMinutes(15.0), cancellationToken);
			}
			catch (OperationCanceledException)
			{
				break;
			}
		}
	}

	private long? MeasureFolder(string dataDir, CancellationToken cancellationToken)
	{
		long? num = TryIdleDu(dataDir, cancellationToken);
		if (num.HasValue)
		{
			return num.GetValueOrDefault();
		}
		if (cancellationToken.IsCancellationRequested || LeaveTheDiskAlone())
		{
			return null;
		}
		long num2 = 0L;
		int num3 = 0;
		EnumerationOptions enumerationOptions = new EnumerationOptions
		{
			RecurseSubdirectories = true,
			IgnoreInaccessible = true,
			AttributesToSkip = FileAttributes.ReparsePoint
		};
		foreach (FileInfo item in new DirectoryInfo(dataDir).EnumerateFiles("*", enumerationOptions))
		{
			if (cancellationToken.IsCancellationRequested)
			{
				return null;
			}
			if ((++num3 & 0x1F) == 0)
			{
				if (LeaveTheDiskAlone())
				{
					return null;
				}
				Thread.Sleep(20);
			}
			try
			{
				num2 += item.Length;
			}
			catch
			{
			}
		}
		return num2;
	}

	private long? TryIdleDu(string dataDir, CancellationToken cancellationToken)
	{
		if (!OperatingSystem.IsLinux())
		{
			return null;
		}
		Process process = null;
		try
		{
			process = Process.Start(new ProcessStartInfo
			{
				FileName = "ionice",
				RedirectStandardOutput = true,
				RedirectStandardError = true,
				UseShellExecute = false,
				ArgumentList = { "-c", "3", "du", "-sb", "--", dataDir }
			});
			if (process == null)
			{
				return null;
			}
			while (!process.WaitForExit(500))
			{
				if (cancellationToken.IsCancellationRequested || LeaveTheDiskAlone())
				{
					try
					{
						process.Kill(entireProcessTree: true);
					}
					catch
					{
					}
					return null;
				}
			}
			string text = process.StandardOutput.ReadToEnd();
			int i;
			for (i = 0; i < text.Length; i++)
			{
				char c = text[i];
				if (c < '0' || c > '9')
				{
					break;
				}
			}
			if (i == 0 || !long.TryParse(text.AsSpan(0, i), NumberStyles.None, CultureInfo.InvariantCulture, out var result))
			{
				return null;
			}
			return result;
		}
		catch
		{
			return null;
		}
		finally
		{
			process?.Dispose();
		}
	}

	private async Task RefreshPriceAsync(CancellationToken cancellationToken)
	{
		try
		{
			await _prices.EnsureHistoryAsync(cancellationToken);
		}
		catch
		{
		}
		while (!cancellationToken.IsCancellationRequested)
		{
			try
			{
				decimal? num = await _node.ReadPriceAsync(cancellationToken);
				if (num.HasValue)
				{
					decimal valueOrDefault = num.GetValueOrDefault();
					_prices.Add(DateTimeOffset.UtcNow, valueOrDefault);
					string priceText = AlgoFormat.Price(valueOrDefault);
					lock (_priceGate)
					{
						_priceUsd = valueOrDefault;
						_priceText = priceText;
					}
					_prices.Save();
				}
			}
			catch
			{
			}
			try
			{
				await Task.Delay(TimeSpan.FromSeconds(60.0), cancellationToken);
			}
			catch (OperationCanceledException)
			{
				break;
			}
		}
	}

	private void RefreshPriceChanges()
	{
		_changeHour.Value = FormatChange(_prices.Change(TimeSpan.FromHours(1.0)));
		_changeDay.Value = FormatChange(_prices.Change(TimeSpan.FromHours(24.0)));
		_changeWeek.Value = FormatChange(_prices.Change(TimeSpan.FromDays(7.0)));
		_changeMonth.Value = FormatChange(_prices.Change(TimeSpan.FromDays(30.0)));
		_changeYear.Value = FormatChange(_prices.Change(TimeSpan.FromDays(365.0)));
	}

	private static string FormatChange(decimal? pct)
	{
		if (pct.HasValue)
		{
			decimal valueOrDefault = pct.GetValueOrDefault();
			return AlgoFormat.Percent(valueOrDefault);
		}
		return "—";
	}

	private void DrawFrame()
	{
		//IL_00d7: Unknown result type (might be due to invalid IL or missing references)
		//IL_00dd: Expected O, but got Unknown
		//IL_0061: Unknown result type (might be due to invalid IL or missing references)
		//IL_0067: Expected O, but got Unknown
		if (DateTime.UtcNow - _lastChartUtc >= TimeSpan.FromSeconds(2.0))
		{
			DrawCharts();
			_lastChartUtc = DateTime.UtcNow;
		}
		DrawLamp();
		if (_rewardWriter == null)
		{
			return;
		}
		if (_fanfare == FanfareKind.None)
		{
			if (_idleDrawn)
			{
				return;
			}
			SKCanvas val = new SKCanvas(_rewardWriter.Bitmap);
			try
			{
				_painter.DrawIdle(val, _rewardWriter.Width, _rewardWriter.Height);
				_rewardWriter.Invalidate();
				_idleDrawn = true;
				return;
			}
			finally
			{
				((IDisposable)val)?.Dispose();
			}
		}
		float num = (float)((DateTime.UtcNow - _fanfareStartUtc).TotalSeconds / _fanfareSeconds);
		SKCanvas val2 = new SKCanvas(_rewardWriter.Bitmap);
		try
		{
			if (num >= 1f)
			{
				_fanfare = FanfareKind.None;
				_painter.DrawIdle(val2, _rewardWriter.Width, _rewardWriter.Height);
				_rewardWriter.Invalidate();
				_idleDrawn = true;
			}
			else
			{
				double totalSeconds = (DateTime.UtcNow - _fanfareStartUtc).TotalSeconds;
				_painter.Draw(val2, _rewardWriter.Width, _rewardWriter.Height, num, _fanfare, _fanfareAlgo, _look, _introLabel, _outroLabel, _picture, totalSeconds);
				_rewardWriter.Invalidate();
			}
		}
		finally
		{
			((IDisposable)val2)?.Dispose();
		}
	}

	private void DrawCharts()
	{
		long now = DateTimeOffset.UtcNow.ToUnixTimeSeconds();
		DrawOneChart("price-24h", "PAST 24 HOURS", TimeSpan.FromHours(24.0), 1, now);
		DrawOneChart("price-7d", "PAST 7 DAYS", TimeSpan.FromDays(7.0), 60, now);
		DrawOneChart("price-30d", "PAST 30 DAYS", TimeSpan.FromDays(30.0), 60, now);
		DrawOneChart("price-365d", "PAST 365 DAYS", TimeSpan.FromDays(365.0), 1440, now);
		DrawStatusWord();
		DrawCreatedChart("created-7d", 7);
		DrawCreatedChart("created-30d", 30);
		DrawLuck();
		DrawStreak();
		DrawShare();
		DrawUpgrade();
		DrawSpark();
	}

	private void DrawLuck()
	{
		//IL_001b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0021: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue("luck-meter", out IPluginImageWriter value))
		{
			return;
		}
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			SceneArt.Luck(val, value.Width, value.Height, _luckKnown, _luckDelta, _luck.Value);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawStreak()
	{
		//IL_0021: Unknown result type (might be due to invalid IL or missing references)
		//IL_0027: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue("streak-marks", out IPluginImageWriter value))
		{
			return;
		}
		DateTimeOffset now = DateTimeOffset.Now;
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			SceneArt.Streak(val, value.Width, value.Height, _stats.CreatedByDay(14, now), _stats.PayoutStreak(now));
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawShare()
	{
		//IL_0100: Unknown result type (might be due to invalid IL or missing references)
		//IL_0107: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue("stake-bar", out IPluginImageWriter value))
		{
			return;
		}
		bool flag = _supplyKnown && _stakeKnown && _onlineMicro > 0;
		decimal num = (flag ? ((decimal)_stakeMicro / (decimal)_onlineMicro * 100m) : 0m);
		float num2 = ((num >= 10m) ? 100f : ((num >= 1m) ? 10f : ((num >= 0.1m) ? 1f : 0.1f)));
		string scale = ((num2 >= 100f) ? "of online stake" : ("full bar is " + ((num2 < 1f) ? num2.ToString("0.00", CultureInfo.InvariantCulture) : num2.ToString("0", CultureInfo.InvariantCulture)) + "%"));
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			SceneArt.Share(val, value.Width, value.Height, flag, flag ? AlgoFormat.Share(num) : "—", flag ? ((float)(num / (decimal)num2)) : 0f, scale);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawUpgrade()
	{
		//IL_015b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0162: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue("upgrade-ring", out IPluginImageWriter value))
		{
			return;
		}
		float fill = 0f;
		string center = "—";
		string side = "Waiting";
		bool alert = false;
		if (_statusKnown)
		{
			side = AlgoFormat.Upgrade(_statusRound, _nextRound, _nextSupported, _roundSeconds, _nextVersion);
			if (_nextRound > _statusRound && _roundSeconds > 0.0)
			{
				double num = (double)(_nextRound - _statusRound) * _roundSeconds / 86400.0;
				fill = 1f - Math.Clamp((float)(num / 30.0), 0f, 1f);
				center = ((num >= 2.0) ? Math.Floor(num).ToString("0", CultureInfo.InvariantCulture) : ((num >= 1.0 / 24.0) ? (Math.Max(1.0, Math.Floor(num * 24.0)).ToString("0", CultureInfo.InvariantCulture) + "h") : "Now"));
				alert = !_nextSupported;
			}
			else
			{
				center = "—";
				side = "None scheduled";
			}
		}
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			SceneArt.Upgrade(val, value.Width, value.Height, fill, alert, center, side);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawSpark()
	{
		//IL_0036: Unknown result type (might be due to invalid IL or missing references)
		//IL_003d: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue("payout-spark", out IPluginImageWriter value))
		{
			return;
		}
		DateTimeOffset utcNow = DateTimeOffset.UtcNow;
		long num = utcNow.ToUnixTimeSeconds() / 60;
		long fromMinute = num - 43200;
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			SceneArt.Spark(val, value.Width, value.Height, _stats.Payouts(TimeSpan.FromDays(30.0), utcNow), fromMinute, num);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private SKColor StatusColor()
	{
		//IL_0036: Unknown result type (might be due to invalid IL or missing references)
		//IL_003b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0057: Unknown result type (might be due to invalid IL or missing references)
		//IL_003f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0044: Unknown result type (might be due to invalid IL or missing references)
		//IL_0048: Unknown result type (might be due to invalid IL or missing references)
		//IL_004d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0051: Unknown result type (might be due to invalid IL or missing references)
		//IL_0056: Unknown result type (might be due to invalid IL or missing references)
		return (SKColor)(_status.Value switch
		{
			"Synced" => _syncedColor, 
			"Syncing" => _syncingColor, 
			"No access" => _noAccessColor, 
			_ => _stoppedColor, 
		});
	}

	private void DrawStatusWord()
	{
		//IL_001b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0021: Expected O, but got Unknown
		//IL_003a: Unknown result type (might be due to invalid IL or missing references)
		if (!_chartWriters.TryGetValue("status-color", out IPluginImageWriter value))
		{
			return;
		}
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			StatusArt.Word(val, value.Width, value.Height, _status.Value, StatusColor());
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawLamp()
	{
		//IL_001b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0021: Expected O, but got Unknown
		//IL_002f: Unknown result type (might be due to invalid IL or missing references)
		if (!_chartWriters.TryGetValue("status-lights", out IPluginImageWriter value))
		{
			return;
		}
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			StatusArt.Lamp(val, value.Width, value.Height, StatusColor(), DateTime.UtcNow.TimeOfDay.TotalSeconds);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawOneChart(string id, string title, TimeSpan window, int bucketMinutes, long now)
	{
		//IL_0026: Unknown result type (might be due to invalid IL or missing references)
		//IL_002c: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue(id, out IPluginImageWriter value))
		{
			return;
		}
		(long, decimal)[] points = _prices.Window(window, bucketMinutes);
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			PriceChart.Draw(val, value.Width, value.Height, title, points, now - (long)window.TotalSeconds, now);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawCreatedChart(string id, int days)
	{
		//IL_0029: Unknown result type (might be due to invalid IL or missing references)
		//IL_002f: Expected O, but got Unknown
		if (!_chartWriters.TryGetValue(id, out IPluginImageWriter value))
		{
			return;
		}
		int[] days2 = _stats.CreatedByDay(days, DateTimeOffset.Now);
		SKCanvas val = new SKCanvas(value.Bitmap);
		try
		{
			CreatedChart.Draw(val, value.Width, value.Height, days2);
			value.Invalidate();
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private string ActivePicture()
	{
		if (File.Exists(_typedPicture))
		{
			return _typedPicture;
		}
		if (!File.Exists(_chosenPicture))
		{
			return "";
		}
		return _chosenPicture;
	}

	private static CelebrationLook LookFrom(string label)
	{
		return label switch
		{
			"Gold" => CelebrationLook.Gold, 
			"Ice" => CelebrationLook.Ice, 
			"Ember" => CelebrationLook.Ember, 
			"Plain" => CelebrationLook.Plain, 
			"Burst" => CelebrationLook.Burst, 
			"Medal" => CelebrationLook.Medal, 
			"Ribbon" => CelebrationLook.Ribbon, 
			"Confetti" => CelebrationLook.Confetti, 
			"Ticket" => CelebrationLook.Ticket, 
			"Spotlight" => CelebrationLook.Spotlight, 
			"Custom picture" => CelebrationLook.Custom, 
			_ => CelebrationLook.TealGold, 
		};
	}

	private static PluginSensor[] CreateCounters(string prefix, string title, string? unit = null)
	{
		//IL_0047: Unknown result type (might be due to invalid IL or missing references)
		//IL_004d: Expected O, but got Unknown
		PluginSensor[] array = (PluginSensor[])(object)new PluginSensor[Periods.Length];
		for (int i = 0; i < Periods.Length; i++)
		{
			(Period, string, string) tuple = Periods[i];
			array[i] = new PluginSensor(prefix + "-" + tuple.Item2, title + " " + tuple.Item3, 0f, unit);
		}
		return array;
	}

	private static PluginContainer Folder(string id, string name, PluginSensor[] sensors)
	{
		//IL_0003: Unknown result type (might be due to invalid IL or missing references)
		//IL_0009: Expected O, but got Unknown
		PluginContainer val = new PluginContainer(id, name, false);
		foreach (PluginSensor item in sensors)
		{
			val.Entries.Add((IPluginData)(object)item);
		}
		return val;
	}
}
