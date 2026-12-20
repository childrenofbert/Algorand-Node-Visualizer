using System;

namespace InfoPanel.Algorand;

internal readonly record struct VoteMark(long Round, long LastVote, DateTime Utc);
