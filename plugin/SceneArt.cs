using System;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal static class SceneArt
{
	private static readonly SKColor Card = new SKColor((byte)7, (byte)16, (byte)18, (byte)230);

	private static readonly SKColor Teal = new SKColor((byte)46, (byte)230, (byte)199);

	private static readonly SKColor Gold = new SKColor((byte)245, (byte)193, (byte)108);

	private static readonly SKColor Red = new SKColor(byte.MaxValue, (byte)122, (byte)110);

	private static readonly SKColor Ink = new SKColor((byte)214, (byte)228, (byte)226);

	private static readonly SKColor Dim = new SKColor((byte)140, (byte)166, (byte)164);

	private static readonly SKColor Track = new SKColor((byte)46, (byte)72, (byte)74);

	public static void Luck(SKCanvas canvas, int width, int height, bool known, double delta, string label)
	{
		//IL_001e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0024: Expected O, but got Unknown
		//IL_0024: Unknown result type (might be due to invalid IL or missing references)
		//IL_0029: Unknown result type (might be due to invalid IL or missing references)
		//IL_0030: Unknown result type (might be due to invalid IL or missing references)
		//IL_003b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0034: Unknown result type (might be due to invalid IL or missing references)
		//IL_0046: Expected O, but got Unknown
		//IL_0097: Unknown result type (might be due to invalid IL or missing references)
		//IL_009c: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a3: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ae: Unknown result type (might be due to invalid IL or missing references)
		//IL_00bb: Expected O, but got Unknown
		//IL_0145: Unknown result type (might be due to invalid IL or missing references)
		//IL_014a: Unknown result type (might be due to invalid IL or missing references)
		//IL_014c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0151: Unknown result type (might be due to invalid IL or missing references)
		//IL_0158: Unknown result type (might be due to invalid IL or missing references)
		//IL_0159: Unknown result type (might be due to invalid IL or missing references)
		//IL_0160: Unknown result type (might be due to invalid IL or missing references)
		//IL_0167: Unknown result type (might be due to invalid IL or missing references)
		//IL_0174: Expected O, but got Unknown
		//IL_013e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0137: Unknown result type (might be due to invalid IL or missing references)
		CardFill(canvas, width, height);
		SKTypeface val = Face();
		try
		{
			SKFont val2 = new SKFont(val, 28f, 1f, 0f);
			try
			{
				SKPaint val3 = new SKPaint
				{
					IsAntialias = true,
					Color = (known ? Ink : Dim)
				};
				try
				{
					DrawCentered(canvas, known ? label : "Waiting", (float)width / 2f, 52f, val2, val3);
					float num = 72f;
					float num2 = width - 72;
					float num3 = height - 52;
					DrawTrack(canvas, num, num2, num3, 16f);
					float num4 = (num + num2) / 2f;
					SKPaint val4 = new SKPaint
					{
						IsAntialias = true,
						Color = Dim,
						StrokeWidth = 2f
					};
					try
					{
						canvas.DrawLine(num4, num3 - 16f, num4, num3 + 16f, val4);
					}
					finally
					{
						((IDisposable)val4)?.Dispose();
					}
					if (!known)
					{
						return;
					}
					float num5 = Math.Clamp((float)(delta / 2.0), -1f, 1f);
					float num6 = num4 + num5 * (num2 - num) / 2f;
					SKColor color = ((delta > 0.05) ? Teal : ((delta < -0.05) ? Red : Gold));
					SKPaint val5 = new SKPaint
					{
						IsAntialias = true,
						Color = color,
						StrokeCap = (SKStrokeCap)1,
						StrokeWidth = 16f
					};
					try
					{
						canvas.DrawLine(num4, num3, num6, num3, val5);
						canvas.DrawCircle(num6, num3, 11f, val5);
					}
					finally
					{
						((IDisposable)val5)?.Dispose();
					}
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

	public static void Streak(SKCanvas canvas, int width, int height, int[] days, int streak)
	{
		//IL_001e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0024: Expected O, but got Unknown
		//IL_0034: Unknown result type (might be due to invalid IL or missing references)
		//IL_003a: Expected O, but got Unknown
		//IL_003a: Unknown result type (might be due to invalid IL or missing references)
		//IL_003f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0046: Unknown result type (might be due to invalid IL or missing references)
		//IL_0047: Unknown result type (might be due to invalid IL or missing references)
		//IL_0052: Expected O, but got Unknown
		//IL_0052: Unknown result type (might be due to invalid IL or missing references)
		//IL_0057: Unknown result type (might be due to invalid IL or missing references)
		//IL_005e: Unknown result type (might be due to invalid IL or missing references)
		//IL_005f: Unknown result type (might be due to invalid IL or missing references)
		//IL_006b: Expected O, but got Unknown
		//IL_006b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0070: Unknown result type (might be due to invalid IL or missing references)
		//IL_0077: Unknown result type (might be due to invalid IL or missing references)
		//IL_0078: Unknown result type (might be due to invalid IL or missing references)
		//IL_0084: Expected O, but got Unknown
		//IL_0107: Unknown result type (might be due to invalid IL or missing references)
		//IL_010c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0115: Expected O, but got Unknown
		//IL_0115: Unknown result type (might be due to invalid IL or missing references)
		//IL_011a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0121: Unknown result type (might be due to invalid IL or missing references)
		//IL_0128: Unknown result type (might be due to invalid IL or missing references)
		//IL_0135: Expected O, but got Unknown
		//IL_0167: Unknown result type (might be due to invalid IL or missing references)
		//IL_018e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0187: Unknown result type (might be due to invalid IL or missing references)
		CardFill(canvas, width, height);
		SKTypeface val = Face();
		try
		{
			SKFont val2 = new SKFont(val, 22f, 1f, 0f);
			try
			{
				SKFont val3 = new SKFont(val, 13f, 1f, 0f);
				try
				{
					SKPaint val4 = new SKPaint
					{
						IsAntialias = true,
						Color = Ink
					};
					try
					{
						SKPaint val5 = new SKPaint
						{
							IsAntialias = true,
							Color = Dim
						};
						try
						{
							SKPaint val6 = new SKPaint
							{
								IsAntialias = true,
								Color = Gold
							};
							try
							{
								string text = ((streak == 1) ? "1 DAY" : (streak + " DAYS"));
								canvas.DrawText(text, 28f, 40f, val2, val4);
								if (days.Length == 0)
								{
									return;
								}
								float num = 36f;
								float num2 = ((float)(width - 36) - num) / (float)days.Length;
								float num3 = height - 58;
								float num4 = Math.Min(14f, num2 * 0.32f);
								DateTime dateTime = DateTime.Today.AddDays(1 - days.Length);
								SKPaint val7 = new SKPaint
								{
									IsAntialias = true
								};
								try
								{
									SKPaint val8 = new SKPaint
									{
										IsAntialias = true,
										Style = (SKPaintStyle)1,
										StrokeWidth = 2.5f
									};
									try
									{
										for (int i = 0; i < days.Length; i++)
										{
											bool flag = i == days.Length - 1;
											bool num5 = days[i] > 0;
											float num6 = num + num2 * (float)i + num2 / 2f;
											if (num5)
											{
												val7.Color = Gold;
												canvas.DrawCircle(num6, num3, num4, val7);
											}
											else
											{
												val8.Color = (flag ? Gold : Track);
												canvas.DrawCircle(num6, num3, num4, val8);
											}
											string text2 = dateTime.AddDays(i).Day.ToString();
											float num7 = val3.MeasureText(text2, (SKPaint)null);
											canvas.DrawText(text2, num6 - num7 / 2f, (float)(height - 22), val3, flag ? val6 : val5);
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

	public static void Share(SKCanvas canvas, int width, int height, bool known, string percent, float fill, string scale)
	{
		//IL_001e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0024: Expected O, but got Unknown
		//IL_0034: Unknown result type (might be due to invalid IL or missing references)
		//IL_003a: Expected O, but got Unknown
		//IL_003a: Unknown result type (might be due to invalid IL or missing references)
		//IL_003f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0046: Unknown result type (might be due to invalid IL or missing references)
		//IL_0051: Unknown result type (might be due to invalid IL or missing references)
		//IL_004a: Unknown result type (might be due to invalid IL or missing references)
		//IL_005c: Expected O, but got Unknown
		//IL_005c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0061: Unknown result type (might be due to invalid IL or missing references)
		//IL_0068: Unknown result type (might be due to invalid IL or missing references)
		//IL_0069: Unknown result type (might be due to invalid IL or missing references)
		//IL_0075: Expected O, but got Unknown
		//IL_00e0: Unknown result type (might be due to invalid IL or missing references)
		//IL_00e5: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ec: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ed: Unknown result type (might be due to invalid IL or missing references)
		//IL_00f7: Unknown result type (might be due to invalid IL or missing references)
		//IL_00fe: Unknown result type (might be due to invalid IL or missing references)
		//IL_010b: Expected O, but got Unknown
		CardFill(canvas, width, height);
		SKTypeface val = Face();
		try
		{
			SKFont val2 = new SKFont(val, 32f, 1f, 0f);
			try
			{
				SKFont val3 = new SKFont(val, 15f, 1f, 0f);
				try
				{
					SKPaint val4 = new SKPaint
					{
						IsAntialias = true,
						Color = (known ? Ink : Dim)
					};
					try
					{
						SKPaint val5 = new SKPaint
						{
							IsAntialias = true,
							Color = Dim
						};
						try
						{
							DrawCentered(canvas, known ? percent : "Waiting", (float)width / 2f, 48f, val2, val4);
							float num = 48f;
							float num2 = width - 48;
							float num3 = height - 46;
							DrawTrack(canvas, num, num2, num3, 12f);
							if (!known)
							{
								return;
							}
							float num4 = num + Math.Clamp(fill, 0f, 1f) * (num2 - num);
							SKPaint val6 = new SKPaint
							{
								IsAntialias = true,
								Color = Teal,
								StrokeCap = (SKStrokeCap)1,
								StrokeWidth = 12f
							};
							try
							{
								if (num4 - num > 2f)
								{
									canvas.DrawLine(num, num3, num4, num3, val6);
								}
								canvas.DrawCircle(Math.Max(num, num4), num3, 8f, val6);
								DrawCentered(canvas, scale, (float)width / 2f, height - 18, val3, val5);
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

	public static void Upgrade(SKCanvas canvas, int width, int height, float fill, bool alert, string center, string side)
	{
		//IL_005a: Unknown result type (might be due to invalid IL or missing references)
		//IL_005f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0066: Unknown result type (might be due to invalid IL or missing references)
		//IL_006d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0078: Unknown result type (might be due to invalid IL or missing references)
		//IL_0079: Unknown result type (might be due to invalid IL or missing references)
		//IL_0085: Expected O, but got Unknown
		//IL_0086: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a1: Unknown result type (might be due to invalid IL or missing references)
		//IL_00a6: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ad: Unknown result type (might be due to invalid IL or missing references)
		//IL_00b4: Unknown result type (might be due to invalid IL or missing references)
		//IL_00bf: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c6: Unknown result type (might be due to invalid IL or missing references)
		//IL_00d2: Unknown result type (might be due to invalid IL or missing references)
		//IL_00cb: Unknown result type (might be due to invalid IL or missing references)
		//IL_00de: Expected O, but got Unknown
		//IL_0135: Unknown result type (might be due to invalid IL or missing references)
		//IL_013c: Expected O, but got Unknown
		//IL_00df: Unknown result type (might be due to invalid IL or missing references)
		//IL_014d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0154: Expected O, but got Unknown
		//IL_0154: Unknown result type (might be due to invalid IL or missing references)
		//IL_0159: Unknown result type (might be due to invalid IL or missing references)
		//IL_0160: Unknown result type (might be due to invalid IL or missing references)
		//IL_0161: Unknown result type (might be due to invalid IL or missing references)
		//IL_016d: Expected O, but got Unknown
		//IL_016d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0172: Unknown result type (might be due to invalid IL or missing references)
		//IL_0179: Unknown result type (might be due to invalid IL or missing references)
		//IL_017a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0186: Expected O, but got Unknown
		//IL_01d8: Unknown result type (might be due to invalid IL or missing references)
		CardFill(canvas, width, height);
		float num = Math.Min(height - 36, 150);
		float num2 = 28f + num / 2f;
		float num3 = (float)height / 2f;
		SKRect val = default(SKRect);
		val = new SKRect(num2 - num / 2f, num3 - num / 2f, num2 + num / 2f, num3 + num / 2f);
		SKPaint val2 = new SKPaint
		{
			IsAntialias = true,
			Style = (SKPaintStyle)1,
			StrokeWidth = 12f,
			Color = Track
		};
		try
		{
			canvas.DrawArc(val, -90f, 360f, false, val2);
			if (fill > 0.01f)
			{
				SKPaint val3 = new SKPaint
				{
					IsAntialias = true,
					Style = (SKPaintStyle)1,
					StrokeWidth = 12f,
					StrokeCap = (SKStrokeCap)1,
					Color = (alert ? Red : Teal)
				};
				try
				{
					canvas.DrawArc(val, -90f, Math.Clamp(fill, 0f, 1f) * 360f, false, val3);
				}
				finally
				{
					((IDisposable)val3)?.Dispose();
				}
			}
			SKTypeface val4 = Face();
			try
			{
				SKFont val5 = new SKFont(val4, (float)((center.Length > 4) ? 18 : 26), 1f, 0f);
				try
				{
					SKFont val6 = new SKFont(val4, 24f, 1f, 0f);
					try
					{
						SKPaint val7 = new SKPaint
						{
							IsAntialias = true,
							Color = Ink
						};
						try
						{
							SKPaint val8 = new SKPaint
							{
								IsAntialias = true,
								Color = Dim
							};
							try
							{
								DrawCentered(canvas, center, num2, num3 + 8f, val5, val7);
								float num4 = num2 + num / 2f + 28f;
								float num5 = val6.MeasureText(side, (SKPaint)null);
								float num6 = (float)(width - 28) - num4;
								SKFont val9 = (SKFont)((!(num5 > num6)) ? ((object)val6) : ((object)new SKFont(val4, 18f, 1f, 0f)));
								canvas.DrawText(side, num4, num3 + 8f, val9, (side == "Waiting") ? val8 : val7);
								if (val9 != val6)
								{
									((SKNativeObject)val9).Dispose();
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
			((IDisposable)val2)?.Dispose();
		}
	}

	public static void Spark(SKCanvas canvas, int width, int height, (long Minute, long Micro)[] payouts, long fromMinute, long toMinute)
	{
		//IL_001e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0024: Expected O, but got Unknown
		//IL_0024: Unknown result type (might be due to invalid IL or missing references)
		//IL_0029: Unknown result type (might be due to invalid IL or missing references)
		//IL_0030: Unknown result type (might be due to invalid IL or missing references)
		//IL_0031: Unknown result type (might be due to invalid IL or missing references)
		//IL_003c: Expected O, but got Unknown
		//IL_006e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0073: Unknown result type (might be due to invalid IL or missing references)
		//IL_007a: Unknown result type (might be due to invalid IL or missing references)
		//IL_007b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0085: Unknown result type (might be due to invalid IL or missing references)
		//IL_0092: Expected O, but got Unknown
		//IL_00bb: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c2: Expected O, but got Unknown
		//IL_00c2: Unknown result type (might be due to invalid IL or missing references)
		//IL_00c7: Unknown result type (might be due to invalid IL or missing references)
		//IL_00ce: Unknown result type (might be due to invalid IL or missing references)
		//IL_00cf: Unknown result type (might be due to invalid IL or missing references)
		//IL_00db: Expected O, but got Unknown
		//IL_0153: Unknown result type (might be due to invalid IL or missing references)
		//IL_0158: Unknown result type (might be due to invalid IL or missing references)
		//IL_015f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0160: Unknown result type (might be due to invalid IL or missing references)
		//IL_016a: Unknown result type (might be due to invalid IL or missing references)
		//IL_0171: Unknown result type (might be due to invalid IL or missing references)
		//IL_017e: Expected O, but got Unknown
		//IL_017e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0183: Unknown result type (might be due to invalid IL or missing references)
		//IL_018a: Unknown result type (might be due to invalid IL or missing references)
		//IL_018b: Unknown result type (might be due to invalid IL or missing references)
		//IL_0197: Expected O, but got Unknown
		CardFill(canvas, width, height);
		SKTypeface val = Face();
		try
		{
			SKFont val2 = new SKFont(val, 15f, 1f, 0f);
			try
			{
				SKPaint val3 = new SKPaint
				{
					IsAntialias = true,
					Color = Dim
				};
				try
				{
					canvas.DrawText("PAYOUTS", 28f, 36f, val2, val3);
					float num = 36f;
					float num2 = width - 36;
					float num3 = height - 28;
					float num4 = 52f;
					SKPaint val4 = new SKPaint
					{
						IsAntialias = true,
						Color = Track,
						StrokeWidth = 2f
					};
					try
					{
						canvas.DrawLine(num, num3, num2, num3, val4);
						if (payouts.Length == 0 || toMinute <= fromMinute)
						{
							SKFont val5 = new SKFont(val, 16f, 1f, 0f);
							try
							{
								SKPaint val6 = new SKPaint
								{
									IsAntialias = true,
									Color = Dim
								};
								try
								{
									DrawCentered(canvas, "No payouts yet", (float)width / 2f, (num4 + num3) / 2f, val5, val6);
									return;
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
						long num5 = 1L;
						(long, long)[] array = payouts;
						for (int i = 0; i < array.Length; i++)
						{
							(long, long) tuple = array[i];
							if (tuple.Item2 > num5)
							{
								num5 = tuple.Item2;
							}
						}
						SKPaint val7 = new SKPaint
						{
							IsAntialias = true,
							Color = Gold,
							StrokeCap = (SKStrokeCap)1,
							StrokeWidth = 3f
						};
						try
						{
							SKPaint val8 = new SKPaint
							{
								IsAntialias = true,
								Color = Gold
							};
							try
							{
								float num6 = num2 - num;
								float num7 = num3 - num4;
								array = payouts;
								for (int i = 0; i < array.Length; i++)
								{
									(long, long) tuple2 = array[i];
									float num8 = num + (float)(tuple2.Item1 - fromMinute) / (float)(toMinute - fromMinute) * num6;
									float num9 = Math.Max(8f, (float)tuple2.Item2 / (float)num5 * num7);
									canvas.DrawLine(num8, num3, num8, num3 - num9, val7);
									canvas.DrawCircle(num8, num3 - num9, 4.5f, val8);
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
						((IDisposable)val4)?.Dispose();
					}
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

	private static void CardFill(SKCanvas canvas, int width, int height)
	{
		//IL_0001: Unknown result type (might be due to invalid IL or missing references)
		//IL_001f: Unknown result type (might be due to invalid IL or missing references)
		//IL_002e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0034: Expected O, but got Unknown
		//IL_0034: Unknown result type (might be due to invalid IL or missing references)
		//IL_0039: Unknown result type (might be due to invalid IL or missing references)
		//IL_0040: Unknown result type (might be due to invalid IL or missing references)
		//IL_0041: Unknown result type (might be due to invalid IL or missing references)
		//IL_004c: Expected O, but got Unknown
		canvas.Clear(SKColors.Transparent);
		SKRoundRect val = new SKRoundRect(SKRect.Create(8f, 8f, (float)(width - 16), (float)(height - 16)), 22f, 22f);
		SKPaint val2 = new SKPaint
		{
			IsAntialias = true,
			Color = Card
		};
		try
		{
			canvas.DrawRoundRect(val, val2);
		}
		finally
		{
			((IDisposable)val2)?.Dispose();
		}
	}

	private static void DrawTrack(SKCanvas canvas, float left, float right, float y, float thickness)
	{
		//IL_0000: Unknown result type (might be due to invalid IL or missing references)
		//IL_0005: Unknown result type (might be due to invalid IL or missing references)
		//IL_000c: Unknown result type (might be due to invalid IL or missing references)
		//IL_000d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0017: Unknown result type (might be due to invalid IL or missing references)
		//IL_001e: Unknown result type (might be due to invalid IL or missing references)
		//IL_0027: Expected O, but got Unknown
		SKPaint val = new SKPaint
		{
			IsAntialias = true,
			Color = Track,
			StrokeCap = (SKStrokeCap)1,
			StrokeWidth = thickness
		};
		try
		{
			canvas.DrawLine(left, y, right, y, val);
		}
		finally
		{
			((IDisposable)val)?.Dispose();
		}
	}

	private static void DrawCentered(SKCanvas canvas, string text, float x, float baseline, SKFont font, SKPaint paint)
	{
		float num = font.MeasureText(text, (SKPaint)null);
		canvas.DrawText(text, x - num / 2f, baseline, font, paint);
	}

	private static SKTypeface Face()
	{
		return SKTypeface.FromFamilyName("Segoe UI") ?? SKTypeface.CreateDefault();
	}
}
