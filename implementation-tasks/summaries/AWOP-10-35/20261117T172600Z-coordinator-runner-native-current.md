# Runnerの現行入力に対するNativeビルド

- Worker: coordinator
- Outcome: native build completed; unsigned distribution validation pending
- Execution Repository: runner、protocol
- Updated At: 2026-11-17T17:26:00Z

## 検証

- Runnerの入力結合SHA-256 `1f01e706b42c21dc2961b4da8e4fe6d8df28fc42bc9c5803328da276f39f7700`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` に対応する隔離コピーで、TypeScriptと3つのmacOS Native実行ファイルをビルドした。
- Nativeのコンパイルは既存のビルドと同じソース・最適化・framework指定を使い、module cacheは検証用コピー内に置いた。外部通信とKeychain操作は許可していない。
- 同じビルドから未署名DMGを作成しようとしたが、`hdiutil` の実行に失敗した。作成・検証の成功は確認できていない。

## 留保

- 未署名DMG、署名・公証、実Guest、正式受入の成功を示す結果ではない。
