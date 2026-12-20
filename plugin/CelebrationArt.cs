using System;
using System.Globalization;
using System.Runtime.CompilerServices;
using System.Text;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal sealed class CelebrationArt : IDisposable
{
	private readonly record struct Palette(SKColor Accent, SKColor Highlight, bool ShowCard)
	{
		[CompilerGenerated]
		private bool PrintMembers(StringBuilder builder)
		{
			//IL_000e: Unknown result type (might be due to invalid IL or missing references)
			//IL_0013: Unknown result type (might be due to invalid IL or missing references)
			//IL_0035: Unknown result type (might be due to invalid IL or missing references)
			//IL_003a: Unknown result type (might be due to invalid IL or missing references)
			builder.Append("Accent = ");
			SKColor val = Accent;
			builder.Append(val.ToString());
			builder.Append(", Highlight = ");
			val = Highlight;
			builder.Append(val.ToString());
			builder.Append(", ShowCard = ");
			builder.Append(ShowCard.ToString());
			return true;
		}
	}

	private SKTypeface? _typeface;

	private SKTypeface? _bold;

	public void Draw(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo, CelebrationLook look)
	{
		if (!(alpha <= 0.01f))
		{
			switch (look)
			{
			case CelebrationLook.Burst:
				DrawBurst(canvas, width, height, t, alpha, kind, algo);
				break;
			case CelebrationLook.Medal:
				DrawMedal(canvas, width, height, t, alpha, kind, algo);
				break;
			case CelebrationLook.Ribbon:
				DrawRibbon(canvas, width, height, t, alpha, kind, algo);
				break;
			case CelebrationLook.Confetti:
				DrawConfetti(canvas, width, height, t, alpha, kind, algo);
				break;
			case CelebrationLook.Ticket:
				DrawTicket(canvas, width, height, t, alpha, kind, algo);
				break;
			case CelebrationLook.Spotlight:
				DrawSpotlight(canvas, width, height, t, alpha, kind, algo);
				break;
			default:
				DrawCard(canvas, width, height, t, alpha, kind, algo, PaletteFor(look));
				break;
			}
		}
	}

	public void DrawMissing(SKCanvas canvas, int width, int height, float alpha)
	{
		//IL_0038: Unknown result type (might be due to invalid IL or missing references)
		Text(canvas, "Choose a celebration picture", (float)width / 2f, (float)height / 2f + 8f, 28f, new SKColor((byte)214, (byte)228, (byte)226, A(alpha)), bold: true);
	}

	public void Dispose()
	{
		if (_typeface != null && _typeface != SKTypeface.Default)
		{
			((SKNativeObject)_typeface).Dispose();
		}
		if (_bold != null && _bold != SKTypeface.Default && _bold != _typeface)
		{
			((SKNativeObject)_bold).Dispose();
		}
	}

	private SKTypeface Face(bool bold)
	{
		if (bold)
		{
			return _bold ?? (_bold = OpenFace(bold: true));
		}
		return _typeface ?? (_typeface = OpenFace(bold: false));
	}

	private static SKTypeface OpenFace(bool bold)
	{
		try
		{
			return (bold ? SKTypeface.FromFamilyName("Segoe UI", SKFontStyle.Bold) : SKTypeface.FromFamilyName("Segoe UI")) ?? SKTypeface.Default;
		}
		catch
		{
			return SKTypeface.Default;
		}
	}

	private void DrawCard(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo, Palette palette)
	{
		//IL_015a: Unknown result type (might be due to invalid IL or missing references)
		//IL_015f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0166: Unknown result type (might be due to invalid IL or missing references)
		//IL_016d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0178: Unknown result type (might be due to invalid IL or missing references)
		//IL_017f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0182: Unknown result type (might be due to invalid IL or missing references)
		//IL_0187: Unknown result type (might be due to invalid IL or missing references)
		//IL_0198: Unknown result type (might be due to invalid IL or missing references)
		//IL_01a3: Expected O, but got Unknown
		//IL_003e: Unknown result type (might be due to invalid IL or missing references)
		//IL_004d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0053: Expected O, but got Unknown
		//IL_0053: Unknown result type (might be due to invalid IL or missing references)
		//IL_0058: Unknown result type (might be due to invalid IL or missing references)
		//IL_005f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0066: Unknown result type (might be due to invalid IL or missing references)
		//IL_0071: Unknown result type (might be due to invalid IL or missing references)
		//IL_0074: Unknown result type (might be due to invalid IL or missing references)
		//IL_0079: Unknown result type (might be due to invalid IL or missing references)
		//IL_008a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0094: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a7: Expected O, but got Unknown
		//IL_02d5: Unknown result type (might be due to invalid IL or missing references)
		//IL_031e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0323: Unknown result type (might be due to invalid IL or missing references)
		//IL_032e: Unknown result type (might be due to invalid IL or missing references)
		//IL_01e8: Unknown result type (might be due to invalid IL or missing references)
		//IL_020b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0212: Unknown result type (might be due to invalid IL or missing references)
		//IL_0232: Unknown result type (might be due to invalid IL or missing references)
		//IL_0237: Unknown result type (might be due to invalid IL or missing references)
		//IL_0242: Unknown result type (might be due to invalid IL or missing references)
		//IL_027b: Unknown result type (might be due to invalid IL or missing references)
		//IL_029c: Unknown result type (might be due to invalid IL or missing references)
		//IL_02a1: Unknown result type (might be due to invalid IL or missing references)
		//IL_02ac: Unknown result type (might be due to invalid IL or missing references)
		//IL_00be: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c3: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ca: Unknown result type (might be due to invalid IL or missing references)
		//IL_00dd: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e9: Expected O, but got Unknown
		//IL_0100: Unknown result type (might be due to invalid IL or missing references)
		//IL_0105: Unknown result type (might be due to invalid IL or missing references)
		//IL_010c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0113: Unknown result type (might be due to invalid IL or missing references)
		//IL_011e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0121: Unknown result type (might be due to invalid IL or missing references)
		//IL_0126: Unknown result type (might be due to invalid IL or missing references)
		//IL_0137: Unknown result type (might be due to invalid IL or missing references)
		//IL_0143: Expected O, but got Unknown
		float num = (float)width / 2f;
		float num2 = (float)height / 2f;
		SKColor val3;
		if (palette.ShowCard)
		{
			SKRoundRect val = new SKRoundRect(SKRect.Create((float)width * 0.08f, (float)height * 0.12f, (float)width * 0.84f, (float)height * 0.76f), 32f, 32f);
			SKPaint val2 = new SKPaint
			{
				IsAntialias = true,
				Style = (SKPaintStyle)1,
				StrokeWidth = 6f
			};
			val3 = palette.Accent;
			val2.Color = val3.WithAlpha(A(alpha * 0.35f));
			val2.MaskFilter = SKMaskFilter.CreateBlur((SKBlurStyle)0, 8f);
			SKPaint val4 = val2;
			try
			{
				canvas.DrawRoundRect(val, val4);
			}
			finally
			{
				((IDisposable)val4)?.Dispose();
			}
			SKPaint val5 = new SKPaint
			{
				IsAntialias = true,
				Color = new SKColor((byte)7, (byte)16, (byte)18, A(alpha * 0.9f))
			};
			try
			{
				canvas.DrawRoundRect(val, val5);
			}
			finally
			{
				((IDisposable)val5)?.Dispose();
			}
			SKPaint val6 = new SKPaint
			{
				IsAntialias = true,
				Style = (SKPaintStyle)1,
				StrokeWidth = 1.5f
			};
			val3 = palette.Accent;
			val6.Color = val3.WithAlpha(A(alpha * 0.7f));
			SKPaint val7 = val6;
			try
			{
				canvas.DrawRoundRect(val, val7);
			}
			finally
			{
				((IDisposable)val7)?.Dispose();
			}
		}
		SKPaint val8 = new SKPaint
		{
			IsAntialias = true,
			Style = (SKPaintStyle)1,
			StrokeWidth = 3f,
			StrokeCap = (SKStrokeCap)1
		};
		val3 = palette.Highlight;
		val8.Color = val3.WithAlpha(A(alpha * 0.9f));
		SKPaint val9 = val8;
		try
		{
			if (kind == FanfareKind.Reward)
			{
				float num3 = 340f * Ease(Math.Clamp(t / 0.62f, 0f, 1f));
				canvas.DrawArc(SKRect.Create(num - 150f, num2 - 46f, 300f, 108f), -90f, num3, false, val9);
				Sparks(canvas, num, num2 + 8f, t, alpha, palette.Accent, palette.Highlight);
				float baseline = num2 - 22f;
				val3 = palette.Accent;
				Text(canvas, "BLOCK REWARD", num, baseline, 15f, val3.WithAlpha(A(alpha)), bold: false);
				Text(canvas, Amount(algo, t), num, num2 + 22f, 60f, new SKColor(byte.MaxValue, byte.MaxValue, byte.MaxValue, A(alpha)), bold: true);
				float baseline2 = num2 + 50f;
				val3 = palette.Highlight;
				Text(canvas, "ALGO", num, baseline2, 16f, val3.WithAlpha(A(alpha)), bold: false);
			}
			else
			{
				canvas.DrawArc(SKRect.Create(num - 120f, num2 - 78f, 240f, 90f), 200f, 140f * Ease(Math.Clamp(t / 0.5f, 0f, 1f)), false, val9);
				float baseline3 = num2 + 12f;
				val3 = palette.Accent;
				Text(canvas, "BLOCK CREATED", num, baseline3, 36f, val3.WithAlpha(A(alpha)), bold: true);
			}
		}
		finally
		{
			((IDisposable)val9)?.Dispose();
		}
	}

	private void DrawBurst(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo)
	{
		//IL_0035: Unknown result type (might be due to invalid IL or missing references)
		//IL_003a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0043: Expected O, but got Unknown
		//IL_0047: Unknown result type (might be due to invalid IL or missing references)
		//IL_0072: Unknown result type (might be due to invalid IL or missing references)
		//IL_0077: Unknown result type (might be due to invalid IL or missing references)
		//IL_008b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0090: Unknown result type (might be due to invalid IL or missing references)
		//IL_00cb: Unknown result type (might be due to invalid IL or missing references)
		//IL_00d0: Unknown result type (might be due to invalid IL or missing references)
		//IL_00d7: Unknown result type (might be due to invalid IL or missing references)
		//IL_00de: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e5: Unknown result type (might be due to invalid IL or missing references)
		//IL_00f0: Unknown result type (might be due to invalid IL or missing references)
		//IL_010d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0118: Expected O, but got Unknown
		//IL_0208: Unknown result type (might be due to invalid IL or missing references)
		//IL_01ac: Unknown result type (might be due to invalid IL or missing references)
		//IL_01db: Unknown result type (might be due to invalid IL or missing references)
		float num = (float)width / 2f;
		float num2 = (float)height / 2f + 6f;
		float num3 = Ease(Math.Clamp(t / 0.45f, 0f, 1f));
		SKPaint val = new SKPaint
		{
			IsAntialias = true
		};
		try
		{
			val.Shader = SKShader.CreateRadialGradient(new SKPoint(num, num2), 90f, (SKColor[])(object)new SKColor[2]
			{
				new SKColor((byte)245, (byte)193, (byte)108, A(alpha * 0.35f)),
				new SKColor((byte)245, (byte)193, (byte)108, (byte)0)
			}, new float[2] { 0f, 1f }, (SKShaderTileMode)0);
			canvas.DrawCircle(num, num2, 90f, val);
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
		SKPaint val2 = new SKPaint
		{
			IsAntialias = true,
			Style = (SKPaintStyle)1,
			StrokeCap = (SKStrokeCap)1,
			StrokeWidth = 6f,
			Color = new SKColor(byte.MaxValue, (byte)226, (byte)160, A(alpha * 0.9f))
		};
		try
		{
			canvas.Save();
			canvas.Translate(num, num2);
			canvas.RotateDegrees(num3 * 80f);
			for (int i = 0; i < 10; i++)
			{
				canvas.RotateDegrees(36f);
				float num4 = 70f + 150f * num3;
				canvas.DrawLine(78f, 0f, num4, 0f, val2);
			}
			canvas.Restore();
			if (kind == FanfareKind.Reward)
			{
				Text(canvas, "BLOCK REWARD", num, num2 - 34f, 14f, new SKColor(byte.MaxValue, (byte)226, (byte)160, A(alpha)), bold: false);
				Text(canvas, Amount(algo, t), num, num2 + 18f, 64f, SKColors.White.WithAlpha(A(alpha)), bold: true);
			}
			else
			{
				Text(canvas, "BLOCK CREATED", num, num2 + 10f, 40f, SKColors.White.WithAlpha(A(alpha)), bold: true);
			}
		}
		finally
		{
			((IDisposable)val2)?.Dispose();
		}
	}

	private void DrawMedal(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo)
	{
		//IL_0035: Unknown result type (might be due to invalid IL or missing references)
		//IL_003a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0041: Unknown result type (might be due to invalid IL or missing references)
		//IL_0052: Unknown result type (might be due to invalid IL or missing references)
		//IL_005d: Expected O, but got Unknown
		//IL_009f: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ad: Expected O, but got Unknown
		//IL_00bd: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e5: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ea: Unknown result type (might be due to invalid IL or missing references)
		//IL_0104: Unknown result type (might be due to invalid IL or missing references)
		//IL_0109: Unknown result type (might be due to invalid IL or missing references)
		//IL_011d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0122: Unknown result type (might be due to invalid IL or missing references)
		//IL_0165: Unknown result type (might be due to invalid IL or missing references)
		//IL_016a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0171: Unknown result type (might be due to invalid IL or missing references)
		//IL_0178: Unknown result type (might be due to invalid IL or missing references)
		//IL_0183: Unknown result type (might be due to invalid IL or missing references)
		//IL_0197: Unknown result type (might be due to invalid IL or missing references)
		//IL_01a3: Expected O, but got Unknown
		//IL_0234: Unknown result type (might be due to invalid IL or missing references)
		//IL_01db: Unknown result type (might be due to invalid IL or missing references)
		//IL_0207: Unknown result type (might be due to invalid IL or missing references)
		float num = (float)width / 2f;
		float num2 = (float)height / 2f + 4f;
		float num3 = Ease(Math.Clamp(t / 0.22f, 0f, 1f));
		SKPaint val = new SKPaint
		{
			IsAntialias = true,
			Color = new SKColor((byte)176, (byte)42, (byte)48, A(alpha))
		};
		try
		{
			canvas.DrawRect(num - 28f, num2 + 48f, 22f, 36f * num3, val);
			canvas.DrawRect(num + 6f, num2 + 48f, 22f, 36f * num3, val);
			SKPaint val2 = new SKPaint
			{
				IsAntialias = true
			};
			try
			{
				val2.Shader = SKShader.CreateRadialGradient(new SKPoint(num - 18f, num2 - 22f), 96f, (SKColor[])(object)new SKColor[3]
				{
					new SKColor(byte.MaxValue, (byte)236, (byte)176, A(alpha)),
					new SKColor((byte)232, (byte)176, (byte)62, A(alpha)),
					new SKColor((byte)122, (byte)74, (byte)16, A(alpha))
				}, new float[3] { 0f, 0.62f, 1f }, (SKShaderTileMode)0);
				canvas.DrawCircle(num, num2, 78f, val2);
			}
			finally
			{
				((IDisposable)val2)?.Dispose();
			}
			SKPaint val3 = new SKPaint
			{
				IsAntialias = true,
				Style = (SKPaintStyle)1,
				StrokeWidth = 4f,
				Color = new SKColor((byte)92, (byte)52, (byte)12, A(alpha * 0.8f))
			};
			try
			{
				canvas.DrawCircle(num, num2, 68f, val3);
				if (kind == FanfareKind.Reward)
				{
					Text(canvas, Amount(algo, t), num, num2 + 8f, 32f, new SKColor((byte)62, (byte)36, (byte)8, A(alpha)), bold: true);
					Text(canvas, "ALGO", num, num2 + 32f, 13f, new SKColor((byte)92, (byte)52, (byte)12, A(alpha)), bold: false);
				}
				else
				{
					Text(canvas, "CREATED", num, num2 + 8f, 26f, new SKColor((byte)62, (byte)36, (byte)8, A(alpha)), bold: true);
				}
			}
			finally
			{
				((IDisposable)val3)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawRibbon(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo)
	{
		//IL_0052: Unknown result type (might be due to invalid IL or missing references)
		//IL_0061: Unknown result type (might be due to invalid IL or missing references)
		//IL_0068: Expected O, but got Unknown
		//IL_0068: Unknown result type (might be due to invalid IL or missing references)
		//IL_006d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0074: Unknown result type (might be due to invalid IL or missing references)
		//IL_0082: Unknown result type (might be due to invalid IL or missing references)
		//IL_008e: Expected O, but got Unknown
		//IL_00a6: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ab: Unknown result type (might be due to invalid IL or missing references)
		//IL_00b2: Unknown result type (might be due to invalid IL or missing references)
		//IL_00bf: Unknown result type (might be due to invalid IL or missing references)
		//IL_00cb: Expected O, but got Unknown
		//IL_01a3: Unknown result type (might be due to invalid IL or missing references)
		//IL_0140: Unknown result type (might be due to invalid IL or missing references)
		//IL_0173: Unknown result type (might be due to invalid IL or missing references)
		float num = Ease(Math.Clamp(t / 0.35f, 0f, 1f));
		float num2 = (float)width / 2f;
		float num3 = (float)(width - 80) * num;
		float num4 = num2 - num3 / 2f;
		float num5 = (float)height * 0.3f;
		float num6 = (float)height * 0.4f;
		SKRoundRect val = new SKRoundRect(SKRect.Create(num4, num5, num3, num6), 8f, 8f);
		SKPaint val2 = new SKPaint
		{
			IsAntialias = true,
			Color = new SKColor((byte)20, (byte)110, (byte)102, A(alpha))
		};
		try
		{
			canvas.DrawRoundRect(val, val2);
		}
		finally
		{
			((IDisposable)val2)?.Dispose();
		}
		SKPaint val3 = new SKPaint
		{
			IsAntialias = true,
			Color = new SKColor((byte)8, (byte)58, (byte)54, A(alpha))
		};
		try
		{
			canvas.DrawRect(num4, num5, 18f, num6, val3);
			canvas.DrawRect(num4 + num3 - 18f, num5, 18f, num6, val3);
		}
		finally
		{
			((IDisposable)val3)?.Dispose();
		}
		if (num > 0.45f)
		{
			if (kind == FanfareKind.Reward)
			{
				Text(canvas, "BLOCK REWARD", num2, num5 + 28f, 13f, new SKColor((byte)186, (byte)242, (byte)230, A(alpha)), bold: false);
				Text(canvas, Amount(algo, t), num2, num5 + num6 * 0.62f, 48f, SKColors.White.WithAlpha(A(alpha)), bold: true);
			}
			else
			{
				Text(canvas, "BLOCK CREATED", num2, num5 + num6 * 0.58f, 34f, SKColors.White.WithAlpha(A(alpha)), bold: true);
			}
		}
	}

	private void DrawConfetti(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo)
	{
		//IL_0014: Unknown result type (might be due to invalid IL or missing references)
		//IL_0019: Unknown result type (might be due to invalid IL or missing references)
		//IL_002c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0031: Unknown result type (might be due to invalid IL or missing references)
		//IL_0041: Unknown result type (might be due to invalid IL or missing references)
		//IL_0046: Unknown result type (might be due to invalid IL or missing references)
		//IL_005c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0061: Unknown result type (might be due to invalid IL or missing references)
		//IL_0067: Unknown result type (might be due to invalid IL or missing references)
		//IL_006c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0074: Expected O, but got Unknown
		//IL_00c5: Unknown result type (might be due to invalid IL or missing references)
		//IL_015d: Unknown result type (might be due to invalid IL or missing references)
		//IL_016c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0172: Expected O, but got Unknown
		//IL_0172: Unknown result type (might be due to invalid IL or missing references)
		//IL_0177: Unknown result type (might be due to invalid IL or missing references)
		//IL_017e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0191: Unknown result type (might be due to invalid IL or missing references)
		//IL_019d: Expected O, but got Unknown
		//IL_0248: Unknown result type (might be due to invalid IL or missing references)
		//IL_01e7: Unknown result type (might be due to invalid IL or missing references)
		//IL_021a: Unknown result type (might be due to invalid IL or missing references)
		SKColor[] array = (SKColor[])(object)new SKColor[4]
		{
			new SKColor((byte)46, (byte)230, (byte)199),
			new SKColor((byte)245, (byte)193, (byte)108),
			new SKColor(byte.MaxValue, (byte)122, (byte)110),
			new SKColor((byte)170, (byte)220, byte.MaxValue)
		};
		SKPaint val = new SKPaint
		{
			IsAntialias = true
		};
		try
		{
			for (int i = 0; i < 16; i++)
			{
				float num = 20 + i * 137 % (width - 48);
				float num2 = ((float)(i * 41 % height) + t * (float)height * 2.4f) % (float)(height + 28) - 14f;
				val.Color = array[i % array.Length].WithAlpha(A(alpha));
				canvas.Save();
				canvas.Translate(num, num2);
				canvas.RotateDegrees(((float)(i * 40) + t * 540f) % 360f);
				canvas.DrawRoundRect(-10f, -4f, (float)((i % 2 == 0) ? 20 : 14), 8f, 2f, 2f, val);
				canvas.Restore();
			}
			SKRoundRect val2 = new SKRoundRect(SKRect.Create((float)width * 0.22f, (float)height * 0.28f, (float)width * 0.56f, (float)height * 0.46f), 24f, 24f);
			SKPaint val3 = new SKPaint
			{
				IsAntialias = true,
				Color = new SKColor((byte)7, (byte)16, (byte)18, A(alpha * 0.82f))
			};
			try
			{
				canvas.DrawRoundRect(val2, val3);
			}
			finally
			{
				((IDisposable)val3)?.Dispose();
			}
			float cx = (float)width / 2f;
			if (kind == FanfareKind.Reward)
			{
				Text(canvas, Amount(algo, t), cx, (float)height * 0.5f, 52f, SKColors.White.WithAlpha(A(alpha)), bold: true);
				Text(canvas, "ALGO", cx, (float)height * 0.66f, 16f, new SKColor((byte)245, (byte)193, (byte)108, A(alpha)), bold: false);
			}
			else
			{
				Text(canvas, "BLOCK CREATED", cx, (float)height * 0.54f, 32f, SKColors.White.WithAlpha(A(alpha)), bold: true);
			}
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawTicket(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo)
	{
		//IL_0024: Unknown result type (might be due to invalid IL or missing references)
		//IL_0029: Unknown result type (might be due to invalid IL or missing references)
		//IL_0032: Expected O, but got Unknown
		//IL_0038: Unknown result type (might be due to invalid IL or missing references)
		//IL_0047: Unknown result type (might be due to invalid IL or missing references)
		//IL_0052: Expected O, but got Unknown
		//IL_0082: Unknown result type (might be due to invalid IL or missing references)
		//IL_0087: Unknown result type (might be due to invalid IL or missing references)
		//IL_008e: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a5: Unknown result type (might be due to invalid IL or missing references)
		//IL_00b1: Expected O, but got Unknown
		//IL_00bb: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c2: Expected O, but got Unknown
		//IL_011a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0166: Unknown result type (might be due to invalid IL or missing references)
		//IL_016b: Unknown result type (might be due to invalid IL or missing references)
		//IL_020d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0197: Unknown result type (might be due to invalid IL or missing references)
		//IL_01bd: Unknown result type (might be due to invalid IL or missing references)
		//IL_01e9: Unknown result type (might be due to invalid IL or missing references)
		float num = (float)width * 0.12f;
		float num2 = (float)height * 0.16f;
		float num3 = (float)width * 0.76f;
		float num4 = (float)height * 0.68f;
		SKPath val = new SKPath
		{
			FillType = (SKPathFillType)1
		};
		try
		{
			val.AddRoundRect(new SKRoundRect(SKRect.Create(num, num2, num3, num4), 16f, 16f), (SKPathDirection)0);
			val.AddCircle(num, num2 + num4 / 2f, 14f, (SKPathDirection)0);
			val.AddCircle(num + num3, num2 + num4 / 2f, 14f, (SKPathDirection)0);
			SKPaint val2 = new SKPaint
			{
				IsAntialias = true,
				Color = new SKColor((byte)246, (byte)241, (byte)228, A(alpha))
			};
			try
			{
				canvas.DrawPath(val, val2);
				SKPaint val3 = new SKPaint();
				val3.IsAntialias = true;
				val3.Style = (SKPaintStyle)1;
				val3.StrokeWidth = 2f;
				val3.PathEffect = SKPathEffect.CreateDash(new float[2] { 4f, 6f }, 0f);
				val3.Color = new SKColor((byte)176, (byte)156, (byte)124, A(alpha));
				SKPaint val4 = val3;
				try
				{
					canvas.DrawLine(num + 54f, num2 + 16f, num + 54f, num2 + num4 - 16f, val4);
					float cx = num + num3 * 0.58f;
					SKColor color = new SKColor((byte)28, (byte)36, (byte)34, A(alpha));
					if (kind == FanfareKind.Reward)
					{
						Text(canvas, "PAYOUT", cx, num2 + 36f, 13f, new SKColor((byte)120, (byte)96, (byte)64, A(alpha)), bold: false);
						Text(canvas, Amount(algo, t), cx, num2 + num4 * 0.58f, 48f, color, bold: true);
						Text(canvas, "ALGO", cx, num2 + num4 * 0.78f, 14f, new SKColor((byte)120, (byte)96, (byte)64, A(alpha)), bold: false);
					}
					else
					{
						Text(canvas, "BLOCK CREATED", cx, num2 + num4 * 0.56f, 28f, color, bold: true);
					}
				}
				finally
				{
					((IDisposable)val4)?.Dispose();
				}
			}
			finally
			{
				((IDisposable)val2)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void DrawSpotlight(SKCanvas canvas, int width, int height, float t, float alpha, FanfareKind kind, double algo)
	{
		//IL_0012: Unknown result type (might be due to invalid IL or missing references)
		//IL_0017: Unknown result type (might be due to invalid IL or missing references)
		//IL_001f: Expected O, but got Unknown
		//IL_0022: Unknown result type (might be due to invalid IL or missing references)
		//IL_004a: Unknown result type (might be due to invalid IL or missing references)
		//IL_004f: Unknown result type (might be due to invalid IL or missing references)
		//IL_006f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0074: Unknown result type (might be due to invalid IL or missing references)
		//IL_0088: Unknown result type (might be due to invalid IL or missing references)
		//IL_008d: Unknown result type (might be due to invalid IL or missing references)
		//IL_014c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0104: Unknown result type (might be due to invalid IL or missing references)
		//IL_012c: Unknown result type (might be due to invalid IL or missing references)
		float num = (float)width / 2f;
		float num2 = (float)height / 2f;
		SKPaint val = new SKPaint
		{
			IsAntialias = true
		};
		try
		{
			val.Shader = SKShader.CreateRadialGradient(new SKPoint(num, num2), 480f, (SKColor[])(object)new SKColor[3]
			{
				new SKColor(byte.MaxValue, (byte)244, (byte)214, A(alpha)),
				new SKColor((byte)245, (byte)193, (byte)108, A(alpha * 0.22f)),
				new SKColor((byte)245, (byte)193, (byte)108, (byte)0)
			}, new float[3] { 0f, 0.34f, 1f }, (SKShaderTileMode)0);
			canvas.DrawRect(0f, 0f, (float)width, (float)height, val);
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
		SKColor color = default(SKColor);
		color = new SKColor((byte)42, (byte)28, (byte)8, A(alpha));
		if (kind == FanfareKind.Reward)
		{
			Text(canvas, Amount(algo, t), num, num2 + 8f, 58f, color, bold: true);
			Text(canvas, "BLOCK REWARD", num, num2 + 36f, 14f, new SKColor((byte)92, (byte)62, (byte)18, A(alpha)), bold: false);
		}
		else
		{
			Text(canvas, "BLOCK CREATED", num, num2 + 8f, 36f, color, bold: true);
		}
	}

	private void Sparks(SKCanvas canvas, float cx, float cy, float t, float alpha, SKColor accent, SKColor highlight)
	{
		//IL_0000: Unknown result type (might be due to invalid IL or missing references)
		//IL_0005: Unknown result type (might be due to invalid IL or missing references)
		//IL_000d: Expected O, but got Unknown
		//IL_0097: Unknown result type (might be due to invalid IL or missing references)
		//IL_0093: Unknown result type (might be due to invalid IL or missing references)
		//IL_0099: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a4: Unknown result type (might be due to invalid IL or missing references)
		SKPaint val = new SKPaint
		{
			IsAntialias = true
		};
		try
		{
			float num = Ease(Math.Clamp(t / 0.7f, 0f, 1f));
			for (int i = 0; i < 10; i++)
			{
				double num2 = (double)i / 10.0 * Math.PI * 2.0 - Math.PI / 2.0;
				float num3 = 28f + 150f * num;
				float num4 = cx + (float)Math.Cos(num2) * num3;
				float num5 = cy + (float)Math.Sin(num2) * num3 * 0.36f;
				SKColor val2 = ((i % 2 == 0) ? highlight : accent);
				val.Color = val2.WithAlpha(A(alpha));
				canvas.DrawCircle(num4, num5, 6f, val);
			}
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private void Text(SKCanvas canvas, string text, float cx, float baseline, float size, SKColor color, bool bold)
	{
		//IL_0014: Unknown result type (might be due to invalid IL or missing references)
		//IL_001a: Expected O, but got Unknown
		//IL_001a: Unknown result type (might be due to invalid IL or missing references)
		//IL_001f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0026: Unknown result type (might be due to invalid IL or missing references)
		//IL_0027: Unknown result type (might be due to invalid IL or missing references)
		//IL_002f: Expected O, but got Unknown
		SKFont val = new SKFont(Face(bold), size, 1f, 0f);
		try
		{
			SKPaint val2 = new SKPaint
			{
				IsAntialias = true,
				Color = color
			};
			try
			{
				float num = val.MeasureText(text, (SKPaint)null);
				canvas.DrawText(text, cx - num / 2f, baseline, val, val2);
			}
			finally
			{
				((IDisposable)val2)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private static string Amount(double algo, float t)
	{
		float num = Math.Clamp(t / 0.4f, 0f, 1f);
		int num2 = ((num >= 1f) ? 8 : Math.Max(1, (int)Math.Ceiling(num * 8f)));
		return ((float)(algo * (double)num2 / 8.0)).ToString("+0.000", CultureInfo.InvariantCulture);
	}

	private static float Ease(float t)
	{
		return 1f - (1f - t) * (1f - t) * (1f - t);
	}

	private static byte A(float alpha)
	{
		return (byte)Math.Clamp(alpha * 255f, 0f, 255f);
	}

	private static Palette PaletteFor(CelebrationLook look)
	{
		//IL_0029: Unknown result type (might be due to invalid IL or missing references)
		//IL_003d: Unknown result type (might be due to invalid IL or missing references)
		//IL_005d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0062: Unknown result type (might be due to invalid IL or missing references)
		//IL_0079: Unknown result type (might be due to invalid IL or missing references)
		//IL_008d: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a7: Unknown result type (might be due to invalid IL or missing references)
		//IL_00b8: Unknown result type (might be due to invalid IL or missing references)
		//IL_00d2: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e3: Unknown result type (might be due to invalid IL or missing references)
		return look switch
		{
			CelebrationLook.Gold => new Palette(new SKColor((byte)245, (byte)193, (byte)108), new SKColor(byte.MaxValue, (byte)244, (byte)214), ShowCard: true), 
			CelebrationLook.Ice => new Palette(new SKColor((byte)170, (byte)220, byte.MaxValue), SKColors.White, ShowCard: true), 
			CelebrationLook.Ember => new Palette(new SKColor(byte.MaxValue, (byte)122, (byte)46), new SKColor(byte.MaxValue, (byte)214, (byte)140), ShowCard: true), 
			CelebrationLook.Plain => new Palette(new SKColor((byte)46, (byte)230, (byte)199), new SKColor((byte)245, (byte)193, (byte)108), ShowCard: false), 
			_ => new Palette(new SKColor((byte)46, (byte)230, (byte)199), new SKColor((byte)245, (byte)193, (byte)108), ShowCard: true), 
		};
	}
}
