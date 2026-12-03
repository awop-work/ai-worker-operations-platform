# AWOP-13-09: Decision Checkの通常CI接続削除

- 状態：DONE
- 優先度：P2
- 見積もり：0.5人日
- 対応要件：なし（CI運用調整）
- 対応AC：なし（PR CIの実行範囲）
- 依存：なし

## 目的

Decision Checkを通常のPR／main CIから外し、Ticket追加で全体工数の固定AssertionがCIを不必要に停止させない状態にする。Decision Checker本体と手動実行用コマンドは保持する。

## Write Scope

- `tsconfig.repository-maintenance.json`の通常Compiled Test接続部分
- `.github/workflows/decision-mapping.yml`
- `.github/workflows/open-decisions.yml`
- `implementation-tasks/summaries/tickets/13-decisions/AWOP-13-09`

Product Source、Decision Checker本体、手動実行用`check:decisions`コマンド、`package.json`、既存の他CIは変更しない。Ticket状態はWorkerが変更しない。

## 対象

- [x] 通常の`npm test`でDecision Checker Unit TestをCompiled Test discoveryの対象外にする
- [x] Decision Mapping／Open Decisionsの専用CI Workflowを削除する

## 対象外

- Decision Checker本体の挙動変更
- 手動実行用`check:decisions`コマンドの削除
- `npm run check`の変更（D3のpackage.json変更と重複するため別途扱う）
- Product Source、Schema、Migration、他CIの変更

## 受け入れ条件

- [x] `npm test`がDecision Checker Unit Testを実行しない
- [x] Decision Mapping／Open Decisionsの専用Workflowが通常CIからなくなる
- [x] 既存の手動`npm run check:decisions`とDecision Checker本体は残る
- [x] 変更がWrite Scope内に限定され、他のCIを変更しない

## 検証

- `npm test`
- `npm run check:decisions`の手動コマンドが存在すること
- `git diff --check`

## 追補

専用WorkflowとCompiled Unit Testの接続削除後も、標準Gateの`npm run check`から手動`check:decisions`を呼ぶ接続が残っていた。D3との`package.json` Scope重複が解消したため、[AWOP-13-09-R1](./AWOP-13-09-R1-standard-check-removal.md)で残件を完了する。

| 子 | 依存 | 状態 |
| --- | --- | --- |
| ~~[AWOP-13-09-R1](./AWOP-13-09-R1-standard-check-removal.md)~~ | AWOP-02-03-D3 | DONE |

## Coordinator受入Evidence

- 専用Decision WorkflowとDecision Checker Unit Testの通常Compiled discovery接続削除を既存AWOP-13-09差分で確認済み。
- R1で標準`npm run check`からDecision Check呼び出しを除去し、File Size、Lint、Typecheck、Test、Web Buildを維持したFull Checkのexit 0を確認した。
- 手動`check:decisions` ScriptとDecision Checker本体は残し、通常CIだけから分離した。

## Coordinator実行記録

- Group：AWOP-13-09
- Integration target：`main`
- Group Branch：`codex/w5-awop-05-02`（所有者：Coordinator、Base commit：`c049fd3`）
- Child Task：AWOP-13-09、担当WorkerはDispatch時に決定
