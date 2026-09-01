# AWOP-05-08-C2: Repository Egress Policy

- 状態：DONE
- 優先度：P0
- 見積もり：5人日
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.7
- 対応AC：AC-21、20.1共通安全確認
- 親チケット：AWOP-05-08
- 依存：AWOP-05-08-C0、AWOP-05-08-C1

## Write Scope

- `src/local-runner/egress-policy.ts`（Repository／Provider channelを分離したallowlistと、接続前の宛先判定）
- `tests/unit/awop-05-08-egress-policy.test.ts`
- `tests/integration/awop-05-08-egress-policy.test.ts`
- `implementation-tasks/summaries/AWOP-05-08-C2/`のうち担当Workerが本Ticket用に新規作成するSummaryだけ

`src/local-runner/main.ts`、`src/local-runner/task-execution.ts`、C0／C1の既存Policy実装、Credential Store／Keychain、Transport、Resource／Probe、Schema／Migration、`package.json`、Ticket statusは変更しない。C2は接続前のApplication-level egress Policyとchild／grandchildへ継承する契約を実装し、実Runner Task起動経路へのComposite接続は`AWOP-05-08-I1`で行う。新しいFirewall製品、Network Extension、privileged helper、外部接続や実Credentialは追加しない。

## 目的

Repository由来Commandの通信をRepositoryごとの明示egress allowlistへ制限し、localhost、LAN、link-localを含む未許可宛先を既定拒否する。

## 対象

- [x] Repositoryごとのegress allowlistと用途を定義・適用する
- [x] 未許可宛先を既定拒否する
- [x] localhost、LAN、link-localを既定拒否対象へ含める
- [x] IPv4／IPv6の双方でPolicyを適用する
- [x] AI Provider通信とRepository Commandのegress Policyを分離する
- [x] 子／孫processへ同じegress制限を適用する

## 対象外

- Provider Account Credential保存
- CPU／Memory／実行時間上限
- Firewall製品の汎用管理UI

## 受け入れ条件

- [x] Repository由来Commandは許可された宛先以外へ接続できない
- [x] localhost、LAN、link-localが明示許可なしで利用できない
- [x] AI Provider通信をRepository Commandのallowlistで代用しない
- [x] IPv4／IPv6と子／孫processで同じPolicyが適用される

## 検証

- [x] Unit Test：allowlist Policy生成
- [x] 実macOS Integration Test：許可／拒否宛先
- [x] IPv4、IPv6、localhost、LAN、link-local、孫processの否定Test

## 実装メモ

Repository CommandとAI Provider通信のTrust Boundaryを分離したまま実装する。C3が資源上限と起動可否probeを追加する。

## Coordinator受入判定（2026-09-01）

- Attempt 1を収集し、`completed` Report、担当Summary、実差分を確認した。Write Scopeどおり、egress Policy Source、Unit／Integration Test、Summaryだけが追加されている。
- Repository／Provider channel分離、用途付きexplicit allowlist、default deny、IPv4／IPv6・localhost・LAN・link-local分類、deny時のrequest未実行、child／grandchildの同一immutable Policy継承を確認した。
- Coordinator側でもRunner／Spike typecheck、C2 Unit 7件、Integration 1件、対象Lint、`git diff --check`を確認した。
- 本Ticketの受入はApplication-level egress Policyの完了を示す。OS-level packet filter、実外部許可先、実Runner Task起動経路へのComposite接続は`AWOP-05-08-I1`および適切な実macOS／Release Evidenceで扱い、C2完了をProduction Runnerの有効化とは扱わない。
- 上記により本Ticketを`DONE`へ更新し、依存するC3の着手を許可する。親`AWOP-05-08`はC3とI1が残るため`IN_PROGRESS`のままとする。
