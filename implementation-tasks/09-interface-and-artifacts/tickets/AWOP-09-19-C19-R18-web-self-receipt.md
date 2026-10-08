# AWOP-09-19-C19-R18: Web自己割当からTask受領までの接続

- 状態：DONE
- 優先度：P1
- 見積もり：3人日
- 対応要件：requirements/06-task-assignment.md 9.1、2026-10-08利用者指示
- 対応AC：Web自己割当と受領の一操作化
- 依存：なし（既存CLI受領・明示担当の実装を利用）

## 目的

Webで自分を担当者として保存すればCLIの追加操作なしにTaskを受領し、自分のRunnerで実行へ進める。

## 対象と方針

自己割当の明示保存だけを受領意思として扱う。他人への割当と未割当変更は従来どおり。既に自分に割当済みの未受領Taskも同じ操作から受領できる。受領可能なTaskだけを既存Claim/Lease/Reservation/Runner Commandの耐久処理へ接続し、自己割当と受領は同一Transactionで確定する。失敗時に部分割当・Claim・Execution・Outboxを残さず、理由と対処を表示する。新しい自動pollingや通知起点の受領は追加しない。

## 子Ticket

- AWOP-09-19-C19-R18-C：Control Planeの本人性・自己割当/受領Transaction・Route接続とDB検証。
- AWOP-09-19-C19-R18-W：Cの確定APIへWeb担当者保存を接続し、明示文言・状態更新・エラーと操作テストを実装。

## 対象外

他人の受領意思の代行、WAITINGの暗黙再開、Viewerの受領、Runner/Protocolの仕様変更、無関係なRequest/Impact/Sidebar変更、Commit/Push/PR、外部サービスの操作。

## 受け入れ条件

- [x] 自己割当保存で正式受領とRunner向け実行指示が成立し、Webが正式状態を表示する。
- [x] 既に本人へ割当済みの未受領Taskも同じWeb入口から受領できる。他人/未割当変更は受領しない。
- [x] 最新本人性・Role・依存・競合・Queue・Runner/Repository Bindingと空き枠を確認し、失敗は副作用なく理由を表示する。
- [x] 再送、Web/CLI並行受領、担当変更/指示送信競合で二重実行しない。開始済み/WAITINGは暗黙実行しない。
- [x] 子の局所検証と必要DB否定/競合検証を確認し、Coordinatorが他の差分を保持して通常Sourceへ反映し接続を確認する。

## Coordinator統合受入

C/Wの実差分と固定API、型検査・局所Test、専用DBの正常/拒否/並行受領・transport結果処理・Provider境界28 pass/0 fail/0 skip、Web操作/API/render13 passを確認。通常checkout/Owner SessionへControl Plane20 PathとWeb6 Pathを限定反映し、既存Sourceを保持した。設定は3方向比較で既存登録を保持。Evidenceはacceptance-artifacts/AWOP-09-19-C19-R18/database-verification.md。実AI Provider実行やGitHub副作用は今回の受入検証に含めない。Commit/Push/PRなし。
