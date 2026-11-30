# refactor-current-result-authorization-review 実行Summary

- Task: refactor-current-result-authorization-review
- Worker: slot-1
- Attempt: 41d01c8e-d3a4-40cb-bf02-de145d165b66
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-28T12:45:55.339Z

## 実行結果

指定された source SHA-256 の authorize と production 呼び出し元を読み取りました。残る混在は、同じ拒否理由を返す独立した検査を既存関数内で順番どおりに分けるのが最小の構造修正です。条件の長さ自体を不具合とは判断していません。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/command-outbox/command-result-authorization.ts: b6331937e3908ca6c39ddccaee272a68a8edc725bb083dfeb51cdc4019ddeb51。指定された source SHA と一致。対象ファイルは未コミット変更あり。
- 読み取り専用の source・呼び出し元・要件・unit test 照合: 実施。契約に従い、テスト、DB、ネットワーク、変更操作は実行していません。

## Findings

- 報告（未検証）: 観測: requirements/05-local-runner.md:141-143 は Result ごとの現在のユーザー・Project・Repository・Task・Execution 対応と権限確認、および失効・旧 Execution 更新の拒否を要求する。今回の提案はその判定や拒否理由を変更しない構造整理であり、仕様上の不具合を主張するものではない。
- 報告（未検証）: 共通の制約: command-result-repository.ts:277-304,449-486 は同じ transaction で create・replay の認可を行い、拒否を Audit に渡す。通常の repository transaction は Serializable（同:127-148）。command-outbox-delivery.ts:258-295 は認可成功後に送信状態を条件付き更新し、拒否候補を飛ばす。task-transport.ts:1983-2000,2815-2871 の waiting safe-stop wrapper は EXECUTION_MISMATCH のみを特例再判定し、Serializable transaction 内で結果を保存する。したがって各検査の順序、拒否理由、transaction 内の読み取り時点、早期 return を維持する必要がある。
- 報告（未検証）: 対象1 — command-result-authorization.ts:500-506: Task の record・projectId・taskId の確認後に version の形式検査が混在する。TASK_MISMATCH のまま、identity と version 妥当性を連続する guard に分ける。Task の後、repository・Claim の前という順序を維持する。C1 test:715,846 は stale context と現行 Claim を確認するが、Task の不正 version と identity の個別拒否・同時不正時の優先順は未確認。
- 報告（未検証）: 対象2 — 同:529-543: cancel 時は Claim status、releasedAt、Task displayState の順、通常時は Claim status、releasedAt の順に判定し、EXECUTION_MISMATCH。cancel Claim の状態と Task の CANCELING 条件を、同じ cancel 分岐内で順に分ける。通常 Claim の status と releasedAt は Claim の一つの有効状態として維持できる。C1 test:846 は現行 Claim の選択を確認するが、cancel の各条件と組合せの拒否はこの対象 test では未確認。
- 報告（未検証）: 対象3 — 同:577-584: Execution generation の形式、attemptNumber の形式、Claim generation との一致、command generation との一致の順で EXECUTION_MISMATCH。attempt の形式検査を generation の二つの比較より前に独立させ、generation 検査も前後に分けると元の短絡順序を保てる。最新 attempt の選択は同:545-556 のままにする。C1 test:846 と D0 test:262 は最新 Execution 選択を扱うが、不正 attempt と generation の同時不正・個別拒否は対象 test で未確認。
- 報告（未検証）: 対象4 — 同:607-615: 無効な server clock、次に非 cancel の snapshot expiry を確認し EXECUTION_MISMATCH。clock 妥当性と expiry を同順の guard に分ける。lease 読み取り前の位置を維持する。C1 test:967 と D0 test:302 は期限切れ Lease、C1 test:715 は applicability の期限境界を確認するが、authorize の無効 clock と snapshot expiry の個別・同時不正は未確認。
- 報告（未検証）: 対象5 — 同:263-289,392-413: held Lease は record、leaseId、project/task/claim/runner/session identity、generation 形式・一致、HELD/releasedAt、expiresAt 形式、期限の順。released Lease は同じ identity・generation の後に RELEASED/releasedAt を検査する。呼び出し元の拒否は双方 EXECUTION_MISMATCH。既存 helper 内で record/identity、generation、状態、日付・期限を元の順に段階化する。短絡順を変えず、cancel の released Lease と通常 Lease の分岐や legacy snapshot 判定を変えない。C1 test:967 と D0 test:302 は held Lease expiry を確認するが、各 identity・generation・状態の不正と released Lease の各条件は対象 test で未確認。
- 報告（未検証）: 対象6 — 同:719-728: Session の record・session/runner identity、CONNECTED・closedAt、generation 形式・一致をこの順で検査し SESSION_MISMATCH。identity、接続状態、generation を連続 guard に分ける。runner の USER_MISMATCH 判定より前を維持する。C1 test:715 は closed session と current generation の変更を確認するが、Session 自身の generation 不正・不一致、identity 不一致、複数不正の優先順は未確認。
- 報告（未検証）: 対象7 — 同:764-770: Runner Binding の record・project/runner identity と ACTIVE 状態が混在し RUNNER_BINDING_REVOKED。identity 後に status を別 guard にする。同:780-789 の Repository Runner Binding は既に identity と ALLOWED 状態が分離されており、その形に揃える。owner 確認後、repository 確認前を維持する。C1 test:1217 は runner と permission の失効再読込を確認するが、Runner Binding の identity・状態の個別ケースは対象 test で未確認。
- 報告（未検証）: 対象8 — 同:791-800: Membership の record・project/user identity、roleKey の文字列・非空、ACTIVE・leftAt の順で MEMBERSHIP_REVOKED。identity、roleKey 妥当性、membership 状態をこの順に分け、permission query は全検査後のままにする。C1 test:1217 は permission 失効を確認するが、Membership の各不正および permission query が実行されないことは対象 test で未確認。
- 報告（未検証）: 対象9 — 同:812-819: Permission の record・project/role/operation identity、enabled の順で PERMISSION_REVOKED。identity と enabled を連続 guard に分ける。Membership の roleKey から同 transaction 内で取得する query と、version 判定前の位置を維持する。C1 test:1217 は enabled=false と再読込を確認するが、返された permission の各 identity 不一致は対象 test で未確認。
- 報告（未検証）: 対象10 — 同:849-860: Queue の record・project/task identity、version 形式、generation 形式・一致を順に検査し、続いて version 一致を STATE_VERSION_MISMATCH で検査する。identity、version 形式、generation を元の順に分ける。queueVersion が null のとき query しない挙動と、全検査後に currentQueueVersion を設定する順序を維持する。awop-09-22-c1/command-result-waiting-safe-stop.test.ts:123 は applicability の Queue snapshot を確認するが、authorize の malformed row・generation と version の組合せは未確認。
- 報告（未検証）: 維持するまとまり: 同:314-327 の Result identity は異なる拒否理由を既に順に分離済み。同:329-355 の repository 候補の row identity と一意性は、対象 Task の単一 Repository を解決する一つの判断。同:514-527 の Claim identity と generation、同:558-590 の Execution identity・runner/session binding・状態、同:730-740 の runner identity・owner・失効、同:772-789 の repository と repository-runner binding は既に判断ごとに分かれている。同:830-835 の Task version と waiting safe-stop 例外、同:657-662 の欠落 Lease に対する legacy snapshot 条件、同:382-389 の cancel 表現はそれぞれ一つの適用判断として維持する。
- 報告（未検証）: 検証提案: 修正時は上記の各分割点について、各側の単独不正と複数不正を representative に設定し、元の拒否理由と優先順、後続 query の非実行を確認する。加えて create・replay・delivery と waiting safe-stop wrapper で既存の transaction、Audit、EXECUTION_MISMATCH 特例、expiry 境界が変わらないことを確認する。既存 test の調査は指定された unit 範囲に限り、他の integration test の有無や実行結果は確認していない。

## Follow-up

- なし
