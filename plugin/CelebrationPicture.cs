using System;
using System.IO;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal sealed class CelebrationPicture : IDisposable
{
	private readonly object _gate = new object();

	private SKBitmap[] _frames = Array.Empty<SKBitmap>();

	private int[] _delays = Array.Empty<int>();

	private int _totalMs;

	public bool HasFrames
	{
		get
		{
			lock (_gate)
			{
				return _frames.Length != 0;
			}
		}
	}

	public void Load(string? path)
	{
		SKBitmap[] frames = Array.Empty<SKBitmap>();
		int[] delays = Array.Empty<int>();
		SKBitmap[] array;
		try
		{
			if (!string.IsNullOrWhiteSpace(path) && File.Exists(path))
			{
				Decode(path, out frames, out delays);
			}
		}
		catch
		{
			array = frames;
			for (int i = 0; i < array.Length; i++)
			{
				((SKNativeObject)array[i]).Dispose();
			}
			frames = Array.Empty<SKBitmap>();
			delays = Array.Empty<int>();
		}
		SKBitmap[] frames2;
		lock (_gate)
		{
			frames2 = _frames;
			_frames = frames;
			_delays = delays;
			_totalMs = 0;
			int[] array2 = delays;
			foreach (int num in array2)
			{
				_totalMs += num;
			}
			if (_totalMs <= 0 && frames.Length != 0)
			{
				_totalMs = frames.Length * 100;
			}
		}
		array = frames2;
		for (int i = 0; i < array.Length; i++)
		{
			((SKNativeObject)array[i]).Dispose();
		}
	}

	public bool Draw(SKCanvas canvas, int width, int height, float alpha, double seconds)
	{
		//IL_0091: Unknown result type (might be due to invalid IL or missing references)
		//IL_0096: Unknown result type (might be due to invalid IL or missing references)
		//IL_0098: Unknown result type (might be due to invalid IL or missing references)
		//IL_009d: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00bb: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c7: Expected O, but got Unknown
		//IL_00c9: Unknown result type (might be due to invalid IL or missing references)
		lock (_gate)
		{
			if (_frames.Length == 0 || alpha <= 0.01f)
			{
				return false;
			}
			SKBitmap val = _frames[IndexAt(seconds)];
			float num = Math.Min((float)width * 0.92f / (float)val.Width, (float)height * 0.88f / (float)val.Height);
			float num2 = (float)val.Width * num;
			float num3 = (float)val.Height * num;
			SKRect val2 = SKRect.Create(((float)width - num2) / 2f, ((float)height - num3) / 2f, num2, num3);
			SKPaint val3 = new SKPaint
			{
				IsAntialias = true,
				Color = new SKColor(byte.MaxValue, byte.MaxValue, byte.MaxValue, Alpha(alpha))
			};
			try
			{
				canvas.DrawBitmap(val, val2, val3);
				return true;
			}
			finally
			{
				((IDisposable)val3)?.Dispose();
			}
		}
	}

	public void Dispose()
	{
		lock (_gate)
		{
			SKBitmap[] frames = _frames;
			for (int i = 0; i < frames.Length; i++)
			{
				((SKNativeObject)frames[i]).Dispose();
			}
			_frames = Array.Empty<SKBitmap>();
		}
	}

	private int IndexAt(double seconds)
	{
		if (_frames.Length == 1)
		{
			return 0;
		}
		int num = (int)(seconds * 1000.0) % _totalMs;
		int num2 = 0;
		for (int i = 0; i < _frames.Length; i++)
		{
			num2 += Math.Max(20, _delays[i]);
			if (num < num2)
			{
				return i;
			}
		}
		return _frames.Length - 1;
	}

	private static void Decode(string path, out SKBitmap[] frames, out int[] delays)
	{
		//IL_0064: Unknown result type (might be due to invalid IL or missing references)
		//IL_0069: Unknown result type (might be due to invalid IL or missing references)
		//IL_0073: Unknown result type (might be due to invalid IL or missing references)
		//IL_0078: Unknown result type (might be due to invalid IL or missing references)
		//IL_0083: Unknown result type (might be due to invalid IL or missing references)
		//IL_0088: Unknown result type (might be due to invalid IL or missing references)
		//IL_0099: Unknown result type (might be due to invalid IL or missing references)
		//IL_009a: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a0: Expected O, but got Unknown
		//IL_00ad: Unknown result type (might be due to invalid IL or missing references)
		//IL_00b2: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c8: Unknown result type (might be due to invalid IL or missing references)
		//IL_00dc: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e3: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e5: Unknown result type (might be due to invalid IL or missing references)
		SKCodec val = SKCodec.Create(path);
		try
		{
			if (val == null || val.FrameCount <= 1)
			{
				SKBitmap val2 = SKBitmap.Decode(path) ?? throw new InvalidOperationException();
				try
				{
					frames = (SKBitmap[])(object)new SKBitmap[1] { Fit(val2) };
					delays = new int[1] { 100 };
					return;
				}
				finally
				{
					((IDisposable)val2)?.Dispose();
				}
			}
			int num = Math.Min(val.FrameCount, 48);
			SKImageInfo info = val.Info;
			int width = info.Width;
			info = val.Info;
			SKImageInfo val3 = new SKImageInfo(width, info.Height, (SKColorType)6, (SKAlphaType)2);
			frames = (SKBitmap[])(object)new SKBitmap[num];
			delays = new int[num];
			SKBitmap val4 = new SKBitmap(val3);
			try
			{
				SKCodecOptions val6 = default(SKCodecOptions);
				for (int i = 0; i < num; i++)
				{
					SKCodecFrameInfo val5 = val.FrameInfo[i];
					delays[i] = Math.Max(20, val5.Duration);
					val4.Erase(SKColors.Transparent);
					val6 = new SKCodecOptions(i);
					val.GetPixels(val3, val4.GetPixels(), val6);
					frames[i] = Fit(val4);
				}
			}
			finally
			{
				((IDisposable)val4)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private static SKBitmap Fit(SKBitmap source)
	{
		//IL_0063: Unknown result type (might be due to invalid IL or missing references)
		//IL_0068: Unknown result type (might be due to invalid IL or missing references)
		//IL_006e: Expected O, but got Unknown
		//IL_0072: Unknown result type (might be due to invalid IL or missing references)
		if (source.Width <= 800 && source.Height <= 250)
		{
			return source.Copy();
		}
		float num = Math.Min(800f / (float)source.Width, 250f / (float)source.Height);
		SKBitmap val = new SKBitmap(new SKImageInfo(Math.Max(1, (int)((float)source.Width * num)), Math.Max(1, (int)((float)source.Height * num)), (SKColorType)6, (SKAlphaType)2));
		source.ScalePixels(val, new SKSamplingOptions((SKFilterMode)1, (SKMipmapMode)0));
		return val;
	}

	private static byte Alpha(float alpha)
	{
		return (byte)Math.Clamp(alpha * 255f, 0f, 255f);
	}
}
