using System;
using System.Collections.Generic;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal static class StatusArt
{
	private static readonly Dictionary<string, SKColor> Names = new Dictionary<string, SKColor>(StringComparer.OrdinalIgnoreCase)
	{
		["green"] = new SKColor((byte)61, (byte)220, (byte)120),
		["yellow"] = new SKColor((byte)245, (byte)196, (byte)54),
		["red"] = new SKColor(byte.MaxValue, (byte)84, (byte)84),
		["orange"] = new SKColor(byte.MaxValue, (byte)159, (byte)64),
		["white"] = SKColors.White,
		["teal"] = new SKColor((byte)46, (byte)230, (byte)199),
		["gold"] = new SKColor((byte)245, (byte)193, (byte)108),
		["blue"] = new SKColor((byte)120, (byte)176, byte.MaxValue)
	};

	public static bool TryParse(string? text, out SKColor color)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		//IL_012a: Unknown result type (might be due to invalid IL or missing references)
		//IL_012f: Unknown result type (might be due to invalid IL or missing references)
		color = default(SKColor);
		if (string.IsNullOrWhiteSpace(text))
		{
			return false;
		}
		text = text.Trim();
		if (Names.TryGetValue(text, out color))
		{
			return true;
		}
		string text2;
		if (!text.StartsWith('#'))
		{
			text2 = text;
		}
		else
		{
			string text3 = text;
			text2 = text3.Substring(1, text3.Length - 1);
		}
		string text4 = text2;
		int length = text4.Length;
		bool flag = ((length == 3 || length == 6 || length == 8) ? true : false);
		if (!flag || !IsHex(text4))
		{
			return false;
		}
		if (text4.Length == 3)
		{
			text4 = string.Concat(text4[0], text4[0], text4[1], text4[1], text4[2], text4[2]);
		}
		color = new SKColor(Convert.ToByte(text4.Substring(0, 2), 16), Convert.ToByte(text4.Substring(2, 2), 16), Convert.ToByte(text4.Substring(4, 2), 16), (text4.Length == 8) ? Convert.ToByte(text4.Substring(6, 2), 16) : byte.MaxValue);
		return true;
	}

	public static void Word(SKCanvas canvas, int width, int height, string text, SKColor color)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		//IL_002f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0035: Expected O, but got Unknown
		//IL_005e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0063: Unknown result type (might be due to invalid IL or missing references)
		//IL_006a: Unknown result type (might be due to invalid IL or missing references)
		//IL_006b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0074: Expected O, but got Unknown
		canvas.Clear(SKColors.Transparent);
		SKTypeface val = Face(bold: true);
		try
		{
			SKFont val2 = new SKFont(val, Math.Max(28f, (float)height * 0.62f), 1f, 0f);
			try
			{
				float num = Math.Max(1, width - 48);
				float num2 = val2.MeasureText(text, (SKPaint)null);
				if (num2 > num)
				{
					val2.Size *= num / num2;
				}
				SKPaint val3 = new SKPaint
				{
					IsAntialias = true,
					Color = color
				};
				try
				{
					float num3 = val2.MeasureText(text, (SKPaint)null);
					canvas.DrawText(text, ((float)width - num3) / 2f, (float)height / 2f + val2.Size * 0.34f, val2, val3);
				}
				finally
				{
					((IDisposable)val3)?.Dispose();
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

	public static void Lamp(SKCanvas canvas, int width, int height, SKColor color, double seconds)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		//IL_0077: Unknown result type (might be due to invalid IL or missing references)
		//IL_0078: Unknown result type (might be due to invalid IL or missing references)
		//IL_008a: Unknown result type (might be due to invalid IL or missing references)
		//IL_008f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0091: Unknown result type (might be due to invalid IL or missing references)
		//IL_0097: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a1: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a6: Unknown result type (might be due to invalid IL or missing references)
		//IL_00aa: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c5: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ca: Unknown result type (might be due to invalid IL or missing references)
		//IL_00d5: Unknown result type (might be due to invalid IL or missing references)
		//IL_00da: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e9: Unknown result type (might be due to invalid IL or missing references)
		//IL_010c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0111: Unknown result type (might be due to invalid IL or missing references)
		//IL_0118: Unknown result type (might be due to invalid IL or missing references)
		//IL_0122: Expected O, but got Unknown
		//IL_0156: Unknown result type (might be due to invalid IL or missing references)
		//IL_015b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0162: Unknown result type (might be due to invalid IL or missing references)
		//IL_0169: Unknown result type (might be due to invalid IL or missing references)
		//IL_0175: Expected O, but got Unknown
		//IL_018f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0194: Unknown result type (might be due to invalid IL or missing references)
		//IL_019b: Unknown result type (might be due to invalid IL or missing references)
		//IL_01a2: Unknown result type (might be due to invalid IL or missing references)
		//IL_01b9: Unknown result type (might be due to invalid IL or missing references)
		//IL_01c0: Unknown result type (might be due to invalid IL or missing references)
		//IL_01cc: Expected O, but got Unknown
		//IL_01f4: Unknown result type (might be due to invalid IL or missing references)
		//IL_01f9: Unknown result type (might be due to invalid IL or missing references)
		//IL_0200: Unknown result type (might be due to invalid IL or missing references)
		//IL_0207: Unknown result type (might be due to invalid IL or missing references)
		//IL_021e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0225: Unknown result type (might be due to invalid IL or missing references)
		//IL_0237: Unknown result type (might be due to invalid IL or missing references)
		//IL_0243: Expected O, but got Unknown
		//IL_025b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0295: Unknown result type (might be due to invalid IL or missing references)
		//IL_02a9: Unknown result type (might be due to invalid IL or missing references)
		//IL_02ab: Unknown result type (might be due to invalid IL or missing references)
		//IL_02b2: Unknown result type (might be due to invalid IL or missing references)
		//IL_02b3: Unknown result type (might be due to invalid IL or missing references)
		//IL_02ba: Unknown result type (might be due to invalid IL or missing references)
		//IL_02bc: Unknown result type (might be due to invalid IL or missing references)
		//IL_02df: Unknown result type (might be due to invalid IL or missing references)
		//IL_02e4: Unknown result type (might be due to invalid IL or missing references)
		//IL_02eb: Unknown result type (might be due to invalid IL or missing references)
		//IL_02f5: Expected O, but got Unknown
		//IL_032c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0344: Unknown result type (might be due to invalid IL or missing references)
		//IL_0349: Unknown result type (might be due to invalid IL or missing references)
		//IL_0355: Unknown result type (might be due to invalid IL or missing references)
		//IL_035a: Unknown result type (might be due to invalid IL or missing references)
		//IL_037d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0382: Unknown result type (might be due to invalid IL or missing references)
		//IL_0389: Unknown result type (might be due to invalid IL or missing references)
		//IL_0393: Expected O, but got Unknown
		//IL_03bf: Unknown result type (might be due to invalid IL or missing references)
		//IL_03c6: Expected O, but got Unknown
		//IL_0413: Unknown result type (might be due to invalid IL or missing references)
		//IL_0440: Unknown result type (might be due to invalid IL or missing references)
		//IL_0445: Unknown result type (might be due to invalid IL or missing references)
		//IL_0453: Unknown result type (might be due to invalid IL or missing references)
		//IL_0458: Unknown result type (might be due to invalid IL or missing references)
		//IL_046f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0474: Unknown result type (might be due to invalid IL or missing references)
		//IL_0497: Unknown result type (might be due to invalid IL or missing references)
		//IL_049c: Unknown result type (might be due to invalid IL or missing references)
		//IL_04a3: Unknown result type (might be due to invalid IL or missing references)
		//IL_04ad: Expected O, but got Unknown
		//IL_04ea: Unknown result type (might be due to invalid IL or missing references)
		//IL_0512: Unknown result type (might be due to invalid IL or missing references)
		//IL_0517: Unknown result type (might be due to invalid IL or missing references)
		//IL_052e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0533: Unknown result type (might be due to invalid IL or missing references)
		//IL_054e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0553: Unknown result type (might be due to invalid IL or missing references)
		//IL_055a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0564: Expected O, but got Unknown
		canvas.Clear(SKColors.Transparent);
		float num = (float)Math.Min(width, height) * 0.26f;
		float num2 = (float)width / 2f;
		float num3 = (float)height / 2f;
		float num4 = 0.5f + 0.5f * MathF.Sin((float)(seconds * (Math.PI * 5.0 / 9.0)));
		float x = (float)(seconds * (Math.PI * 4.0 / 15.0));
		float num5 = MathF.Cos(x) * num * 0.07f;
		float num6 = MathF.Sin(x) * num * 0.05f;
		SKColor val = Mix(color, SKColors.White, 0.7f + num4 * 0.14f);
		SKColor val2 = Mix(color, new SKColor((byte)8, (byte)10, (byte)12), 0.62f);
		SKShader val3 = SKShader.CreateRadialGradient(new SKPoint(num2, num3), num * 1.72f, (SKColor[])(object)new SKColor[3]
		{
			color.WithAlpha((byte)150),
			color.WithAlpha((byte)48),
			color.WithAlpha((byte)0)
		}, new float[3] { 0f, 0.42f, 1f }, (SKShaderTileMode)0);
		try
		{
			SKPaint val4 = new SKPaint
			{
				IsAntialias = true,
				Shader = val3
			};
			try
			{
				canvas.DrawCircle(num2, num3, num * 1.72f, val4);
			}
			finally
			{
				((IDisposable)val4)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val3)?.Dispose();
		}
		float num7 = num * 1.18f;
		SKPaint val5 = new SKPaint
		{
			IsAntialias = true,
			Color = new SKColor((byte)16, (byte)20, (byte)22)
		};
		try
		{
			canvas.DrawCircle(num2, num3, num7, val5);
		}
		finally
		{
			((IDisposable)val5)?.Dispose();
		}
		SKPaint val6 = new SKPaint
		{
			IsAntialias = true,
			Style = (SKPaintStyle)1,
			StrokeWidth = Math.Max(2f, num * 0.055f),
			Color = new SKColor((byte)78, (byte)90, (byte)94)
		};
		try
		{
			canvas.DrawCircle(num2, num3, num7 - val6.StrokeWidth * 0.5f, val6);
		}
		finally
		{
			((IDisposable)val6)?.Dispose();
		}
		SKPaint val7 = new SKPaint
		{
			IsAntialias = true,
			Style = (SKPaintStyle)1,
			StrokeWidth = Math.Max(2f, num * 0.035f),
			StrokeCap = (SKStrokeCap)1,
			Color = new SKColor((byte)230, (byte)238, (byte)236, (byte)120)
		};
		try
		{
			SKRect val8 = default(SKRect);
			val8 = new SKRect(num2 - num7, num3 - num7, num2 + num7, num3 + num7);
			canvas.DrawArc(val8, 206f, 78f, false, val7);
		}
		finally
		{
			((IDisposable)val7)?.Dispose();
		}
		SKShader val9 = SKShader.CreateRadialGradient(new SKPoint(num2 - num * 0.18f + num5, num3 - num * 0.22f + num6), num * 1.25f, (SKColor[])(object)new SKColor[3] { val, color, val2 }, new float[3] { 0f, 0.38f, 1f }, (SKShaderTileMode)0);
		try
		{
			SKPaint val10 = new SKPaint
			{
				IsAntialias = true,
				Shader = val9
			};
			try
			{
				canvas.DrawCircle(num2, num3, num, val10);
			}
			finally
			{
				((IDisposable)val10)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val9)?.Dispose();
		}
		SKShader val11 = SKShader.CreateRadialGradient(new SKPoint(num2 + num * 0.15f, num3 + num * 0.35f), num * 0.95f, (SKColor[])(object)new SKColor[2]
		{
			new SKColor((byte)0, (byte)0, (byte)0, (byte)0),
			new SKColor((byte)0, (byte)0, (byte)0, (byte)80)
		}, new float[2] { 0.35f, 1f }, (SKShaderTileMode)0);
		try
		{
			SKPaint val12 = new SKPaint
			{
				IsAntialias = true,
				Shader = val11
			};
			try
			{
				canvas.DrawCircle(num2, num3, num, val12);
			}
			finally
			{
				((IDisposable)val12)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val11)?.Dispose();
		}
		canvas.Save();
		SKPath val13 = new SKPath();
		try
		{
			val13.AddCircle(num2, num3, num * 0.96f, (SKPathDirection)0);
			canvas.ClipPath(val13, (SKClipOperation)1, true);
		}
		finally
		{
			((IDisposable)val13)?.Dispose();
		}
		byte b = (byte)(48f + num4 * 42f);
		SKShader val14 = SKShader.CreateRadialGradient(new SKPoint(num2 + num5 * 1.4f, num3 + num6 * 1.4f), num * (0.62f + num4 * 0.08f), (SKColor[])(object)new SKColor[3]
		{
			new SKColor(byte.MaxValue, byte.MaxValue, byte.MaxValue, b),
			color.WithAlpha((byte)(b / 3)),
			new SKColor(byte.MaxValue, byte.MaxValue, byte.MaxValue, (byte)0)
		}, new float[3] { 0f, 0.45f, 1f }, (SKShaderTileMode)0);
		try
		{
			SKPaint val15 = new SKPaint
			{
				IsAntialias = true,
				Shader = val14
			};
			try
			{
				canvas.DrawCircle(num2, num3, num, val15);
			}
			finally
			{
				((IDisposable)val15)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val14)?.Dispose();
		}
		canvas.Restore();
		SKShader val16 = SKShader.CreateRadialGradient(new SKPoint(num2 - num * 0.32f, num3 - num * 0.36f), num * 0.48f, (SKColor[])(object)new SKColor[2]
		{
			new SKColor(byte.MaxValue, byte.MaxValue, byte.MaxValue, (byte)185),
			new SKColor(byte.MaxValue, byte.MaxValue, byte.MaxValue, (byte)0)
		}, new float[2] { 0f, 1f }, (SKShaderTileMode)0);
		try
		{
			SKPaint val17 = new SKPaint
			{
				IsAntialias = true,
				Shader = val16
			};
			try
			{
				canvas.DrawCircle(num2 - num * 0.26f, num3 - num * 0.3f, num * 0.36f, val17);
			}
			finally
			{
				((IDisposable)val17)?.Dispose();
			}
		}
		finally
		{
			((IDisposable)val16)?.Dispose();
		}
	}

	private static SKColor Mix(SKColor from, SKColor to, float amount)
	{
		//IL_005c: Unknown result type (might be due to invalid IL or missing references)
		return new SKColor(MixChannel(from.Red, to.Red), MixChannel(from.Green, to.Green), MixChannel(from.Blue, to.Blue), MixChannel(from.Alpha, to.Alpha));
		byte MixChannel(byte start, byte end)
		{
			return (byte)((float)(int)start + (float)(end - start) * amount);
		}
	}

	private static bool IsHex(string text)
	{
		foreach (char c in text)
		{
			bool num = c >= '0' && c <= '9';
			bool flag = c >= 'A' && c <= 'F';
			bool flag2 = c >= 'a' && c <= 'f';
			if (!num && !flag && !flag2)
			{
				return false;
			}
		}
		return true;
	}

	private static SKTypeface Face(bool bold)
	{
		SKFontStyle val = (bold ? SKFontStyle.Bold : SKFontStyle.Normal);
		return SKTypeface.FromFamilyName("Segoe UI", val) ?? SKTypeface.CreateDefault();
	}
}
