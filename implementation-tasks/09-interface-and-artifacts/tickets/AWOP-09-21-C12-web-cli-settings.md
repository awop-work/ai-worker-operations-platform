# AWOP-09-21-C12: Project設定からAI許可UIを除き利用CLI表示を整える

- 状態：DONE
- 優先度：P0
- 見積もり：2人日
- 対応要件：`requirements/02-project-access.md`（02-project-access、09-interface-and-artifacts、12-acceptance-scenarios AC-27、commit `9181b82`）
- 対応AC：AWOP-09-21の該当受け入れ条件
- 親：AWOP-09-21
- 依存：AWOP-09-21-C4、AWOP-09-21-C10、AWOP-09-21-C11、AWOP-09-21-C12-D0／D1／D2
- 所有Repository：`awop-web`

## 目的

Project設定からAI許可UIを除き利用CLI表示を整える。

## Write Scope

- `src/app/project-settings/`
- `src/app/current-user/`
- `src/app/runner-settings/`
- `tests/project-settings/`
- `tests/current-user/`
- `tests/runner-settings/`

## 対象

- [x] Project設定のProvider／Adapter許可入力を除く。C4で整理した固定Permission Matrix／現在ユーザー権限一覧を再導入しない
- [x] 利用者自身のRunnerで使用可能なCodex CLI／Claude Codeと未設定時の解除操作を適切な個人領域に表示する

## 対象外

- Provider Account秘密値の表示、CLI本体の設定変更

## 受け入れ条件

- [x] Project AdminでもProject単位のAI許可を編集できない
- [x] Admin／Member／Viewerに不要な権限一覧を表示しない
- [x] CLI未設定と接続可能状態をAPIの事実に従って示す

## 検証

- [x] Role別・CLI状態別の画面Test

## 実装メモ

所有Repositoryは`awop-web`。正式Ticketの受入済み仕様を正本とし、該当Repositoryの既存PRとmainの競合状態、Group Branch／Integration targetを確認してからREADYを判定する。外部Providerへの実接続、GitHubへの送信・Pushは対象とデータを確認し、別途承認範囲を照合する。

## Coordinator Review（CLI状態の前提）

現在の本人Runner APIは接続状態だけを返し、Codex CLI／Claude Codeのローカル設定・利用可否を返さない。旧Project Provider許可を表示根拠に使うと要件§15.4に反する。安全な契約D0、Runner報告D1、本人向けAPI D2を先行子Ticketに分けた。WebはD2の実データを受けてから接続可能／未設定を表示し、根拠のない状態を作らない。

## Coordinator Review（readiness・2026-09-30）

C4／C10／C11／C12-D0／D1／D2はDONE。D2の本人APIは認証済み現行Sessionに基づくCLI状態を返し、専用DBで本人限定・再送・越境・失効・旧Session・更新・切断の全assertionが成功した。Webは対応Group Branchを維持し、既存C6のHuman Gate差分は保持する。本Ticketを個人Runner表示と固有Testへ限定し、C6の変更範囲と分離した。未設定時は既存CLI設定へ案内し、WebからCLI本体の設定を変更する機能を追加しない。日本語表示・補助説明の整理など既存の利用者指摘を反映し、状態を推測しない。局所Role／CLI状態別Testを行い、実接続E2Eは親最終Gateへ集約する。

## Coordinator Review（attempt 1）

Reportと実差分を確認して回収。本人APIのCLI状態を個人メニュー・Runner表示へ接続し、旧Project AI許可入力を再導入していない。Coordinatorの対象9 Testファイルは52件成功・失敗0・skip0。WorkerのTypecheck／Lint／Build成功も確認。ただしWebの`parseRunnerCliAvailability`はUNKNOWNのReasonをCLI_STATUS_UNAVAILABLEだけへ限定しており、Protocol正本`runner-api/cli-availability-contract.ts`が許すUNKNOWN＋CLI_UNSUPPORTEDを拒否する。C12-D2の本人APIが返す有効な未対応状態で表示全体を失敗させないよう、契約のStatus／Reason組合せへ合わせてParserと局所Testを修正する。Protocolの機能や公開依存をこの修正で増やさない。C6のSource／Testは変更しない。IN_PROGRESSを維持する。

## Coordinator Review（最終受入・2026-09-30）

UNKNOWN＋CLI_UNSUPPORTEDを受け入れ、無効なStatus／Reasonの組合せを拒否するParser修正をProtocol正本と照合。API／表示／否定系と個人メニュー接続を確認した。C6と合わせた局所Test54件成功、失敗0・skip0。前回のRole別確認とBuild成功、今回のTypecheck／Test compile／Lint成功を確認した。旧Project AI許可や権限一覧は再導入されていない。実接続E2Eは親最終Gateへ残す。
