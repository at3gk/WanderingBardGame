import SwiftUI

@main
struct WanderingBardApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            BardView()
                .ignoresSafeArea()
                .statusBarHidden()
                .persistentSystemOverlays(.hidden)
        }
    }
}

private struct BardView: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> BardViewController {
        BardViewController()
    }

    func updateUIViewController(_ controller: BardViewController, context: Context) {}
}
