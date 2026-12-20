using System;
using SkiaSharp;

namespace InfoPanel.Algorand;

internal static class CreatedChart
{
	private static readonly SKColor Bar = new SKColor((byte)46, (byte)230, (byte)199);

	private static readonly SKColor Today = new SKColor((byte)245, (byte)193, (byte)108);

	private static readonly SKColor Empty = new SKColor((byte)46, (byte)72, (byte)74);

	private static readonly SKColor Label = new SKColor((byte)214, (byte)228, (byte)226);

	public static void Draw(SKCanvas canvas, int width, int height, int[] days)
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
		//IL_0138: Unknown result type (might be due to invalid IL or missing references)
		//IL_013f: Expected O, but got Unknown
		//IL_0158: Unknown result type (might be due to invalid IL or missing references)
		//IL_015f: Expected O, but got Unknown
		//IL_015f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0164: Unknown result type (might be due to invalid IL or missing references)
		//IL_016b: Unknown result type (might be due to invalid IL or missing references)
		//IL_016c: Unknown result type (might be due to invalid IL or missing references)
		//IL_0178: Expected O, but got Unknown
		//IL_0178: Unknown result type (might be due to invalid IL or missing references)
		//IL_017d: Unknown result type (might be due to invalid IL or missing references)
		//IL_0184: Unknown result type (might be due to invalid IL or missing references)
		//IL_0194: Unknown result type (might be due to invalid IL or missing references)
		//IL_01a0: Expected O, but got Unknown
		//IL_01a0: Unknown result type (might be due to invalid IL or missing references)
		//IL_01a5: Unknown result type (might be due to invalid IL or missing references)
		//IL_01ae: Expected O, but got Unknown
		//IL_021f: Unknown result type (might be due to invalid IL or missing references)
		//IL_0231: Unknown result type (might be due to invalid IL or missing references)
		//IL_0240: Unknown result type (might be due to invalid IL or missing references)
		//IL_0247: Expected O, but got Unknown
		//IL_0218: Unknown result type (might be due to invalid IL or missing references)
		//IL_0211: Unknown result type (might be due to invalid IL or missing references)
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
			if (days.Length == 0)
			{
				return;
			}
			int num = 0;
			foreach (int num2 in days)
			{
				if (num2 > num)
				{
					num = num2;
				}
			}
			float num3 = 28f;
			float num4 = width - 28;
			float num5 = 36f;
			float num6 = height - 34;
			float num7 = Math.Max(1f, (num4 - num3) / (float)days.Length);
			float num8 = Math.Max(2f, num7 - 4f);
			float num9 = Math.Max(1f, num6 - num5);
			DateTime dateTime = DateTime.Today.AddDays(1 - days.Length);
			SKFont val4 = new SKFont(val3 ?? SKTypeface.Default, (float)((num8 >= 16f) ? 13 : 11), 1f, 0f);
			try
			{
				SKFont val5 = new SKFont(val3 ?? SKTypeface.Default, 11f, 1f, 0f);
				try
				{
					SKPaint val6 = new SKPaint
					{
						IsAntialias = true,
						Color = Label
					};
					try
					{
						SKPaint val7 = new SKPaint
						{
							IsAntialias = true,
							Color = new SKColor((byte)140, (byte)166, (byte)164)
						};
						try
						{
							SKPaint val8 = new SKPaint
							{
								IsAntialias = true
							};
							try
							{
								for (int j = 0; j < days.Length; j++)
								{
									bool flag = j == days.Length - 1;
									int num10 = days[j];
									float num11 = ((num10 == 0 || num == 0) ? 3f : Math.Max(3f, (float)num10 / (float)num * num9));
									float num12 = num3 + (float)j * num7 + (num7 - num8) / 2f;
									float num13 = num6 - num11;
									val8.Color = ((num10 == 0) ? Empty : (flag ? Today : Bar));
									SKRoundRect val9 = new SKRoundRect(SKRect.Create(num12, num13, num8, num11), 3f, 3f);
									canvas.DrawRoundRect(val9, val8);
									if (num10 > 0 && num8 >= 12f)
									{
										string text = num10.ToString();
										float num14 = val4.MeasureText(text, (SKPaint)null);
										canvas.DrawText(text, num12 + (num8 - num14) / 2f, num13 - 6f, val4, val6);
									}
									if (num8 >= 14f)
									{
										string text2 = dateTime.AddDays(j).Day.ToString();
										float num15 = val5.MeasureText(text2, (SKPaint)null);
										canvas.DrawText(text2, num12 + (num8 - num15) / 2f, (float)(height - 16), val5, val7);
									}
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
}
