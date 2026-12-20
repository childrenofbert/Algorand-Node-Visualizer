namespace InfoPanel.Algorand;

internal readonly record struct FoundBlock(long Round, long Unix, long PayoutMicro);
