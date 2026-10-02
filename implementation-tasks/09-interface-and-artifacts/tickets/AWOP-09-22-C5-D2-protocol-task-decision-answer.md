# AWOP-09-22-C5-D2: Task追加判断回答の共有契約

- 状態：DONE
- 親：AWOP-09-22-C5
- 所有Repository：awop-protocol
- 優先度：P0
- 見積もり：1人日
- 依存：AWOP-09-22-C5-D0（DONE）
- 対応要件：requirements/05-local-runner.md §11、requirements/06-task-assignment.md 再開

## 目的

既存のWorker追加判断通知へ利用者が明示回答し、Control ServerがTask再開条件へ反映するための型付き共有契約を定義する。既存の判断選択肢を使い、新しい判断種別・自動許可・Request会話の公開は追加しない。

## Write Scope

- `runner-api/task-decision-answer.ts`
- `runner-api/index.ts`（同公開exportのみ）
- `tests/task-decision-answer.test.ts`

## 受け入れ条件

- [x] 既存Task／Execution／Runner／Session／generationと判断event・通知の識別を結び付けるversioned request／resultと厳密Parserを定義する
- [x] 回答は提示済み選択肢への明示回答だけを扱い、未回答・不正回答・拒否を許可へ変換しない
- [x] 冪等操作ID、古い判断・Session・越境・競合・再送の有限結果を型付きで表す。実認可・永続状態照合はControl Planeが所有する
- [x] 正常・不正入力・unknown field・既存契約の境界を対象Test／型検査／Buildで確認する
- [x] ローカルpackage実体を永続引渡し先へ保存し、checksumとAPIをReportへ記録する

## Coordinator Handoff

D1 Reportは既存Runner ProtocolにTask判断回答request/resultがないと特定した。既存Task notificationとWorker eventのidentity・選択肢を先に照合し、それに結び付く最小契約にする。任意shell command、会話全文、Credential、自由な許可代行を契約へ入れない。ProtocolはDB／状態変更／認可判断を実装しない。

標準Protocolの既存09-21／22差分を保全。Branch切替・stash・Commit・GitHub操作なし。Node24の明示Pathと既存依存を使用。外部取得は行わない。後続Control Plane／Runner用packageはCoordinator仕様Repositoryの `node_modules/.cache/awop-coordination/AWOP-09-22-C5-D2/` に保存する。全consumer受入まで保持する。一時DirectoryだけのArtifactでは受入しない。親完了前に公開Push／PRを要求しない。

## READY確認

既存要件とD1の具体的不足を照合、標準ProtocolにActive Workerなし。Runner C5とSource／Test Scope非重複。新機能の追加ではなく未接続の正式契約の補完。

## ローカルpackage引渡し

attempt01の3 Pathと103件成功を照合してcollect。Workerの仕様Repository書込制限により未保管だったpackageをCoordinatorが所定の `node_modules/.cache/awop-coordination/AWOP-09-22-C5-D2/awop-protocol-0.1.0.tgz` へ保存した。SHA256 `a9bfa0131ed3ddc465cd6c159ce7acc01384df66efde67ffa7a242fd5e1857b4` がReportと一致、公開JS／型宣言実体を確認。全consumer受入まで保持する。追加変更や再テストは不要、同成果のcompleted Reportを反映する。generationの通知との照合および永続認可はControl Plane側の責務でありParserだけで許可しない。

## 最終受入

attempt02 completed Reportと3 Source／Test Path、公開export、103件成功、永続package checksum／JS／型宣言を照合。認可・永続状態照合はD1に残し、Protocolは自動許可を実装していない。全consumer受入までpackageを保持する。
