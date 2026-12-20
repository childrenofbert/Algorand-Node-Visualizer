using System;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal sealed class RewardPainter : IDisposable
{
	private readonly CelebrationArt _art = new CelebrationArt();

	public void DrawIdle(SKCanvas canvas, int width, int height)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		canvas.Clear(SKColors.Transparent);
	}

	public void Draw(SKCanvas canvas, int width, int height, float t, FanfareKind kind, double algo, CelebrationLook look, string intro, string outro, CelebrationPicture? picture, double elapsedSeconds)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		canvas.Clear(SKColors.Transparent);
		double num = Math.Floor(Math.Max(0.0, elapsedSeconds) * 15.0) / 15.0;
		float num2 = ((t > 0.02f) ? ((float)(elapsedSeconds / (double)t)) : 4.2f);
		t = ((num2 > 0f) ? Math.Clamp((float)(num / (double)num2), 0f, 1f) : t);
		elapsedSeconds = num;
		MotionPose motionPose = CelebrationMotion.At(intro, outro, t);
		if (motionPose.Alpha <= 0.01f)
		{
			return;
		}
		float num3 = (float)width / 2f;
		float num4 = (float)height / 2f;
		canvas.Save();
		canvas.Translate(motionPose.OffsetX, motionPose.OffsetY);
		canvas.Translate(num3, num4);
		canvas.Scale(Math.Max(0.05f, motionPose.Scale));
		canvas.Translate(0f - num3, 0f - num4);
		if (look == CelebrationLook.Custom)
		{
			if (picture == null || !picture.Draw(canvas, width, height, motionPose.Alpha, elapsedSeconds))
			{
				_art.DrawMissing(canvas, width, height, motionPose.Alpha);
			}
		}
		else
		{
			_art.Draw(canvas, width, height, t, motionPose.Alpha, kind, algo, look);
		}
		canvas.Restore();
	}

	public void Dispose()
	{
		_art.Dispose();
	}
}
