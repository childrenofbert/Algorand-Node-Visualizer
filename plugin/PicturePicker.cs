using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;

namespace InfoPanel.Algorand;

internal static class PicturePicker
{
	[StructLayout(LayoutKind.Sequential, CharSet = CharSet.Auto)]
	private struct OpenFileName
	{
		public int lStructSize;

		public nint hwndOwner;

		public nint hInstance;

		public string lpstrFilter;

		public string lpstrCustomFilter;

		public int nMaxCustFilter;

		public int nFilterIndex;

		public string lpstrFile;

		public int nMaxFile;

		public string lpstrFileTitle;

		public int nMaxFileTitle;

		public string lpstrInitialDir;

		public string lpstrTitle;

		public int Flags;

		public short nFileOffset;

		public short nFileExtension;

		public string lpstrDefExt;

		public nint lCustData;

		public nint lpfnHook;

		public string lpTemplateName;

		public nint pvReserved;

		public int dwReserved;

		public int FlagsEx;
	}

	public static string? Choose()
	{
		if (!OperatingSystem.IsWindows())
		{
			return ChooseOnLinux();
		}
		string selected = null;
		Thread thread = new Thread((ThreadStart)delegate
		{
			selected = Show();
		});
		thread.IsBackground = true;
		thread.SetApartmentState(ApartmentState.STA);
		thread.Start();
		thread.Join();
		return selected;
	}

	private static string? ChooseOnLinux()
	{
		if (ToolOnPath("zenity"))
		{
			return RunTool("zenity", "--file-selection", "--title=Celebration picture", "--file-filter=Pictures | *.png *.jpg *.jpeg *.gif *.bmp *.webp");
		}
		if (ToolOnPath("kdialog"))
		{
			return RunTool("kdialog", "--getopenfilename", Environment.GetFolderPath(Environment.SpecialFolder.UserProfile));
		}
		return null;
	}

	private static bool ToolOnPath(string name)
	{
		string environmentVariable = Environment.GetEnvironmentVariable("PATH");
		if (string.IsNullOrEmpty(environmentVariable))
		{
			return false;
		}
		string[] array = environmentVariable.Split(':', StringSplitOptions.RemoveEmptyEntries);
		for (int i = 0; i < array.Length; i++)
		{
			if (File.Exists(Path.Combine(array[i], name)))
			{
				return true;
			}
		}
		return false;
	}

	private static string? RunTool(string fileName, params string[] args)
	{
		try
		{
			ProcessStartInfo processStartInfo = new ProcessStartInfo
			{
				FileName = fileName,
				RedirectStandardOutput = true,
				RedirectStandardError = true,
				UseShellExecute = false
			};
			foreach (string item in args)
			{
				processStartInfo.ArgumentList.Add(item);
			}
			using Process process = Process.Start(processStartInfo);
			if (process == null)
			{
				return null;
			}
			string text = process.StandardOutput.ReadToEnd().Trim();
			if (!process.WaitForExit(120000))
			{
				return null;
			}
			return (process.ExitCode == 0 && text.Length > 0) ? text : null;
		}
		catch
		{
			return null;
		}
	}

	private static string? Show()
	{
		OpenFileName openFileName = default(OpenFileName);
		openFileName.lpstrFilter = "Pictures\0*.png;*.jpg;*.jpeg;*.gif;*.bmp;*.webp\0\0";
		openFileName.lpstrFile = new string('\0', 520);
		openFileName.nMaxFile = 520;
		openFileName.lpstrTitle = "Celebration picture";
		openFileName.Flags = 530440;
		OpenFileName dialog = openFileName;
		dialog.lStructSize = Marshal.SizeOf(dialog);
		if (!GetOpenFileName(ref dialog))
		{
			return null;
		}
		return dialog.lpstrFile.Split('\0')[0];
	}

	[DllImport("comdlg32.dll", CharSet = CharSet.Auto, SetLastError = true)]
	private static extern bool GetOpenFileName(ref OpenFileName dialog);
}
