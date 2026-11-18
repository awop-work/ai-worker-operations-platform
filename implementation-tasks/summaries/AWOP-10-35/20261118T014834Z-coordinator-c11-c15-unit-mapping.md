# 取消・WAITING単体テストの現行結果照合

- Worker: coordinator
- Outcome: source and existing result mapping completed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T01:48:34Z

## 照合

- 現行Control Plane入力 `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5`、Protocol `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` に対する通常テスト結果を対象ファイルと照合した。今回テストを再実行していない。
- Cancel C0から3件、C2から4件の成功を確認し、権限・Version境界、offline処理、競合の冪等性、Audit失敗の伝播を含めた。対象ファイルSHA-256はC0 `046ce9ed3387efdeb438258a09d454d8ce2bad0fd7ec12cb9a33ba00267b894e`、C2 `0180a754db7cfe5a6f4c01b33ab90fa0797d04845dfdd30cf3eb0b371e7aef23`。
- WAITINGから5件、R4から3件の成功を確認し、Session・Execution・Leaseの不一致、安全停止証明、Claim／Reservation保持と無書込みを含めた。対象ファイルSHA-256はWAITING `be62498a8182e8899c52a1fe86da00ec1e34e4939cd31e7f7a1906d574563600`、R4 `cc5ca95593cd8e8f175cc1fda01e186ea2ad3a5320da645d0ad16950de1911a6`。

## 留保

- 上記は既存の通常テスト結果から選んだ15ケースの照合であり、全ケースの再実行、DBテスト、Hosted CIまたは正式受入を示すものではない。
