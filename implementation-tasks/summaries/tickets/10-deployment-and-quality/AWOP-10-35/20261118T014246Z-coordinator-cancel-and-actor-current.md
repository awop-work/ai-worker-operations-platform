# 取消とBrowser Actorの現行入力検証

- Worker: coordinator
- Outcome: scoped validation completed; formal acceptance pending
- Execution Repository: control-plane、protocol
- Updated At: 2026-11-18T01:42:46Z

## 検証

- Control Plane入力 `3bf9517906236b94e1b5ead4596e9b334aa02bbd61ef6932fcd8544d6c1371b5` とProtocol入力 `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce` に対応する隔離コピーで、定期Cancel DB Gateの3ファイルを専用の移行済みPostgreSQL 16に対して実行した。11件成功、失敗・skip・中断0件、共通TAPガード成功。
- 同じ入力のBrowser operations DB Gateは5ファイル16件成功、失敗・skip・中断0件、共通TAPガード成功。対象には現在のActor Context fixtureの4ケースが含まれる。
- 同じ入力の通常テストではActor ContextのUnit 3件が成功し、Session由来の値、未認証・他Projectの拒否、異なるProjectのresourceに対するfail-closedを確認した。
- Critical DBのWAITINGとR4には、他Projectへの影響、AssigneeのClaim境界、停止証明なし・不正時の書込み拒否と更新済みLeaseの保護を確認する成功ケースが含まれる。Critical 21ファイル実行の終了処理に関する初回失敗と再実行、Demo fixtureの除外は別記録に記載した。

## 留保

- これらはCoordinatorの実行結果であり、Workerによる実行、実ブラウザと実サーバーを通すE2E、Critical全22ファイル、Hosted CIまたは正式受入の成功を示さない。
