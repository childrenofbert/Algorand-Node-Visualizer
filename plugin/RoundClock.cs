using System;

namespace InfoPanel.Algorand;

internal sealed class RoundClock
{
	private DateTimeOffset? _at;

	private long _eventRound;

	private long _seenRound;

	private double _pace;

	public void Note(long eventRound, long lastRound, double pace)
	{
		if (eventRound > 0 && lastRound >= eventRound && (eventRound != _eventRound || lastRound != _seenRound || Math.Abs(pace - _pace) > 0.05 || !_at.HasValue))
		{
			double value = (double)(lastRound - eventRound) * pace;
			_at = DateTimeOffset.UtcNow - TimeSpan.FromSeconds(value);
			_eventRound = eventRound;
			_seenRound = lastRound;
			_pace = pace;
		}
	}

	public string Text(string format)
	{
		DateTimeOffset? at = _at;
		if (at.HasValue)
		{
			DateTimeOffset valueOrDefault = at.GetValueOrDefault();
			return AlgoFormat.Age(DateTimeOffset.UtcNow - valueOrDefault, format);
		}
		return "—";
	}
}
