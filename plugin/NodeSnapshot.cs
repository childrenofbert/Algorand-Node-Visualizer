using System.Collections.Generic;

namespace InfoPanel.Algorand;

internal sealed record NodeSnapshot(bool HealthOk, bool Ready, long LastRound, bool CatchingUp, IReadOnlyList<PartKey> Keys, int Port, long LastHeartbeat, long StakeMicro, bool StakeKnown, long CatchupNs, bool? IncentiveEligible, long NextVersionRound, bool NextVersionSupported, string NextVersion, long OnlineMicro, bool SupplyKnown);
