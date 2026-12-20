namespace InfoPanel.Algorand;

internal readonly record struct PartKey(string Address, long FirstValid, long LastValid, long LastVote);
