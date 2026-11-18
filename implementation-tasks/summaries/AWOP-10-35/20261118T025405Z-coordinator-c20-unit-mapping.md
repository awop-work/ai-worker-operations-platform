# Browser actor context 単体テストの対応確認

- Worker: coordinator
- Outcome: 個別結果の照合成功。正式受入は別途判定。
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T02:54:05Z

## 照合結果

- 現行のactor context単体テストに定義された3件について、記録済み通常テストのTAPから、Session由来のactor context、未認証・他Projectへの非表示、異なるProjectのresource拒否の各テスト名に対応する成功結果を確認した。3件にskip指定はない。
- TAPのSHA-256 `ba25a510aa6174a2cb063fc30bda15d5d02e9f5f37851f14b4f937e1b17010ab` は実行記録に一致し、テストファイルの現行SHA-256は `46e17cf46fedfb2766069a7e7ca8c40c6b095d3e203035cddd38997c561a89e9`。実行時のControl PlaneとProtocolの入力は、それぞれ `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、`7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。
- これは既存記録との照合であり、テストの再実行ではない。通常テスト全体には別のskipと除外があるため、その全体成功を意味しない。
