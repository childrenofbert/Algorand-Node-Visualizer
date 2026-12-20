using System;

namespace InfoPanel.Algorand;

internal static class CelebrationMotion
{
	public static MotionPose At(string intro, string outro, float t)
	{
		if (t < 0.22f)
		{
			return Enter(intro, Ease(t / 0.22f));
		}
		if (t > 0.72f)
		{
			return Exit(outro, Ease((t - 0.72f) / 0.27999997f));
		}
		return new MotionPose(1f, 1f, 0f, 0f);
	}

	private static MotionPose Enter(string intro, float p)
	{
		return intro switch
		{
			"Pop" => new MotionPose(p, 0.55f + 0.45f * BackOut(p), 0f, 0f), 
			"Rise" => new MotionPose(p, 1f, 0f, (1f - p) * 90f), 
			"Drop" => new MotionPose(p, 1f, 0f, (1f - p) * -90f), 
			"Zoom" => new MotionPose(p, 1.45f - 0.45f * p, 0f, 0f), 
			"Slide in" => new MotionPose(Math.Min(1f, p * 1.5f), 1f, (1f - p) * -220f, 0f), 
			"Snap" => new MotionPose(1f, 1f, 0f, 0f), 
			_ => new MotionPose(p, 0.97f + 0.03f * p, 0f, 0f), 
		};
	}

	private static MotionPose Exit(string outro, float p)
	{
		return outro switch
		{
			"Shrink" => new MotionPose(1f - p, 1f - 0.4f * p, 0f, 0f), 
			"Fall" => new MotionPose(1f - p, 1f, 0f, p * 56f), 
			"Zoom out" => new MotionPose(1f - p, 1f + 0.4f * p, 0f, 0f), 
			"Slide out" => new MotionPose(1f - p * 0.25f, 1f, p * 240f, 0f), 
			"Snap" => new MotionPose(1f, 1f, 0f, 0f), 
			_ => new MotionPose(1f - p, 1f, 0f, 0f), 
		};
	}

	private static float Ease(float t)
	{
		return 1f - (1f - t) * (1f - t) * (1f - t);
	}

	private static float BackOut(float t)
	{
		float num = t - 1f;
		return 1f + 2.35f * num * num * num + 1.35f * num * num;
	}
}
