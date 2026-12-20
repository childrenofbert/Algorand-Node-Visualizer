using System;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal static class PriceChart
{
	private static readonly SKColor Up = new SKColor((byte)46, (byte)230, (byte)199);

	private static readonly SKColor Down = new SKColor(byte.MaxValue, (byte)122, (byte)110);

	public static void Draw(SKCanvas canvas, int width, int height, string title, (long Unix, decimal Price)[] points, long fromUnix, long toUnix)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		//IL_001f: Unknown result type (might be due to invalid IL or missing references)
		//IL_002e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0034: Expected O, but got Unknown
		//IL_0034: Unknown result type (might be due to invalid IL or missing references)
		//IL_0039: Unknown result type (might be due to invalid IL or missing references)
		//IL_0040: Unknown result type (might be due to invalid IL or missing references)
		//IL_004b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0057: Expected O, but got Unknown
		//IL_0092: Unknown result type (might be due to invalid IL or missing references)
		//IL_0098: Expected O, but got Unknown
		//IL_0098: Unknown result type (might be due to invalid IL or missing references)
		//IL_009d: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00b4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00bf: Expected O, but got Unknown
		//IL_01fe: Unknown result type (might be due to invalid IL or missing references)
		//IL_01f7: Unknown result type (might be due to invalid IL or missing references)
		//IL_0203: Unknown result type (might be due to invalid IL or missing references)
		//IL_024a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0251: Expected O, but got Unknown
		//IL_0308: Unknown result type (might be due to invalid IL or missing references)
		//IL_030f: Expected O, but got Unknown
		//IL_0333: Unknown result type (might be due to invalid IL or missing references)
		//IL_033f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0350: Unknown result type (might be due to invalid IL or missing references)
		//IL_0355: Unknown result type (might be due to invalid IL or missing references)
		//IL_035f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0364: Unknown result type (might be due to invalid IL or missing references)
		//IL_037f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0384: Unknown result type (might be due to invalid IL or missing references)
		//IL_038b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0392: Unknown result type (might be due to invalid IL or missing references)
		//IL_039c: Expected O, but got Unknown
		//IL_03a6: Unknown result type (might be due to invalid IL or missing references)
		//IL_03ab: Unknown result type (might be due to invalid IL or missing references)
		//IL_03b2: Unknown result type (might be due to invalid IL or missing references)
		//IL_03b9: Unknown result type (might be due to invalid IL or missing references)
		//IL_03c4: Unknown result type (might be due to invalid IL or missing references)
		//IL_03cb: Unknown result type (might be due to invalid IL or missing references)
		//IL_03d2: Unknown result type (might be due to invalid IL or missing references)
		//IL_03d3: Unknown result type (might be due to invalid IL or missing references)
		//IL_03dc: Expected O, but got Unknown
		canvas.Clear(SKColors.Transparent);
		SKRoundRect val = new SKRoundRect(SKRect.Create(8f, 8f, (float)(width - 16), (float)(height - 16)), 22f, 22f);
		SKPaint val2 = new SKPaint
		{
			IsAntialias = true,
			Color = new SKColor((byte)7, (byte)16, (byte)18, (byte)230)
		};
		try
		{
			canvas.DrawRoundRect(val, val2);
		}
		finally
		{
			((IDisposable)val2)?.Dispose();
		}
		SKTypeface val3 = SKTypeface.FromFamilyName("Segoe UI");
		try
		{
			SKFont val4 = new SKFont(val3 ?? SKTypeface.Default, 15f, 1f, 0f);
			try
			{
				SKPaint val5 = new SKPaint
				{
					IsAntialias = true,
					Color = new SKColor((byte)170, (byte)196, (byte)194)
				};
				try
				{
					canvas.DrawText(title, 28f, 34f, val4, val5);
					if (points.Length < 2 || toUnix <= fromUnix)
					{
						DrawMessage(canvas, width, height, "Waiting for price history");
						return;
					}
					decimal item = points[0].Price;
					decimal num = points[0].Price;
					(long, decimal)[] array = points;
					for (int i = 0; i < array.Length; i++)
					{
						(long, decimal) tuple = array[i];
						if (tuple.Item2 < item)
						{
							item = tuple.Item2;
						}
						if (tuple.Item2 > num)
						{
							num = tuple.Item2;
						}
					}
					decimal num2 = Math.Max((num - item) * 0.12m, points[^1].Price * 0.002m);
					item -= num2;
					num += num2;
					if (num <= item)
					{
						num = item + 1m;
					}
					SKColor color = ((points[^1].Price >= points[0].Price) ? Up : Down);
					float num3 = 24f;
					float num4 = width - 24;
					float num5 = 48f;
					float num6 = height - 22;
					float num7 = Math.Max(1f, num4 - num3);
					float num8 = Math.Max(1f, num6 - num5);
					long num9 = toUnix - fromUnix;
					SKPath val6 = new SKPath();
					try
					{
						bool flag = false;
						float num10 = num3;
						float num11 = num3;
						array = points;
						for (int i = 0; i < array.Length; i++)
						{
							(long, decimal) tuple2 = array[i];
							float value = num3 + (float)(tuple2.Item1 - fromUnix) / (float)num9 * num7;
							float value2 = num6 - (float)((tuple2.Item2 - item) / (num - item)) * num8;
							value = Math.Clamp(value, num3, num4);
							value2 = Math.Clamp(value2, num5, num6);
							if (!flag)
							{
								val6.MoveTo(value, value2);
								num10 = value;
								flag = true;
							}
							else
							{
								val6.LineTo(value, value2);
							}
							num11 = value;
						}
						SKPath val7 = new SKPath(val6);
						try
						{
							val7.LineTo(num11, num6);
							val7.LineTo(num10, num6);
							val7.Close();
							SKShader val8 = SKShader.CreateLinearGradient(new SKPoint(0f, num5), new SKPoint(0f, num6), (SKColor[])(object)new SKColor[2]
							{
								color.WithAlpha((byte)70),
								color.WithAlpha((byte)0)
							}, new float[2] { 0f, 1f }, (SKShaderTileMode)0);
							try
							{
								SKPaint val9 = new SKPaint
								{
									IsAntialias = true,
									Style = (SKPaintStyle)0,
									Shader = val8
								};
								try
								{
									canvas.DrawPath(val7, val9);
									SKPaint val10 = new SKPaint
									{
										IsAntialias = true,
										Style = (SKPaintStyle)1,
										StrokeWidth = 2.5f,
										StrokeCap = (SKStrokeCap)1,
										StrokeJoin = (SKStrokeJoin)1,
										Color = color
									};
									try
									{
										canvas.DrawPath(val6, val10);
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
							}
							finally
							{
								((IDisposable)val8)?.Dispose();
							}
						}
						finally
						{
							((IDisposable)val7)?.Dispose();
						}
					}
					finally
					{
						((IDisposable)val6)?.Dispose();
					}
				}
				finally
				{
					((IDisposable)val5)?.Dispose();
				}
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
	}

	private static void DrawMessage(SKCanvas canvas, int width, int height, string message)
	{
		//IL_0024: Unknown result type (might be due to invalid IL or missing references)
		//IL_002a: Expected O, but got Unknown
		//IL_002a: Unknown result type (might be due to invalid IL or missing references)
		//IL_002f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0036: Unknown result type (might be due to invalid IL or missing references)
		//IL_0046: Unknown result type (might be due to invalid IL or missing references)
		//IL_0051: Expected O, but got Unknown
		SKTypeface val = SKTypeface.FromFamilyName("Segoe UI");
		try
		{
			SKFont val2 = new SKFont(val ?? SKTypeface.Default, 16f, 1f, 0f);
			try
			{
				SKPaint val3 = new SKPaint
				{
					IsAntialias = true,
					Color = new SKColor((byte)170, (byte)196, (byte)194)
				};
				try
				{
					float num = val2.MeasureText(message, (SKPaint)null);
					canvas.DrawText(message, ((float)width - num) / 2f, (float)height / 2f + 6f, val2, val3);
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
}
