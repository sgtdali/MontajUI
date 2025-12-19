using System;
using System.IO;
using System.Windows;
using Microsoft.Web.WebView2.Core;
using MontajUI.Desktop.Bridge;

namespace MontajUI.Desktop;

public partial class MainWindow : Window
{
    private readonly BridgeService _bridgeService;

    public MainWindow()
    {
        InitializeComponent();

        _bridgeService = new BridgeService();
        Loaded += MainWindow_Loaded;
    }

    private async void MainWindow_Loaded(object sender, RoutedEventArgs e)
    {
        await WebView.EnsureCoreWebView2Async();

        WebView.CoreWebView2.AddHostObjectToScript("backend", _bridgeService);
        WebView.CoreWebView2.SetVirtualHostNameToFolderMapping(
            "appmedia",
            App.MediaRoot,
            CoreWebView2HostResourceAccessKind.Allow);

#if DEBUG
        WebView.Source = new Uri("http://localhost:3000");
#else
        var appFolder = Path.Combine(AppContext.BaseDirectory, "web");
        WebView.CoreWebView2.SetVirtualHostNameToFolderMapping(
            "appassets",
            appFolder,
            CoreWebView2HostResourceAccessKind.Allow);
        WebView.Source = new Uri("https://appassets/index.html");
#endif
    }
}
