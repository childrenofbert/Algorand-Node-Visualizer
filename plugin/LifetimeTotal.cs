namespace InfoPanel.Algorand;

internal readonly record struct LifetimeTotal(int Blocks, long RewardMicro, long OldestUnix);
