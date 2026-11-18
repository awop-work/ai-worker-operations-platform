# result-authorization-remaining-guards-audit-20261030 実行Summary

- Task: result-authorization-remaining-guards-audit-20261030
- Worker: slot-1
- Attempt: 81491034-61d5-4f1f-9567-5f15d50a56ce
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-30T14:55:49.516Z

## 実行結果

指定されたソース全体を読み取り専用で監査し、残る複合ガード、拒否理由、関連テスト、読み取り順序と挙動上の注意点を整理した。ソースの SHA-256 は指定値と一致した。コードの変更やテストの実行はしていない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/command-outbox/command-result-authorization.ts: 指定値 8c4b4b405eae2a68574be7a3f04b930d9f861df12d83bd95d738e8216e975dc5 と一致。
- ソース、関連テスト、requirements/05-local-runner.md の静的確認: 完了。DB 接続やテスト実行は依頼の制約に従い行っていない。

## Findings

- 報告（未検証）: 観察: Result と Command の project、execution、session、generation は個別に比較され、それぞれ PROJECT_MISMATCH、EXECUTION_MISMATCH、SESSION_MISMATCH、RESTORE_GENERATION_MISMATCH で拒否する。続いて ProjectContext と safeParameters の task、execution、session を検査する。safeParameters の不正な識別子も対応する不一致になる。該当箇所: src/control-server/persistence/command-outbox/command-result-authorization.ts:318、:361、:445。
- 報告（未検証）: 観察: Project と Task はレコードの存在・識別子を検査し、Task の不正な version も TASK_MISMATCH とする。TaskRepository は全行の project・task・repository 識別子と、候補がちょうど１件であること、指定された safeParameters.repositoryId との一致を同じ REPOSITORY_MISMATCH にまとめる。該当箇所: command-result-authorization.ts:333、:500。
- 報告（未検証）: 観察: Claim はレコード、project・task・claim・assignee・runner の識別子、generation の型、結果種別ごとの status・releasedAt を検査し、いずれも EXECUTION_MISMATCH とする。Cancel はさらに Task が CANCELING であることを要求する。該当箇所: command-result-authorization.ts:520。
- 報告（未検証）: 観察: Execution は現在の Claim 内の最新 attempt を全 status から選び、レコードと project・task・claim・command execution の一致、Claim の runner と Command の session への結合、generation の型と Claim・Command との一致、attempt の妥当性、結果種別ごとの status を検査する。これらは EXECUTION_MISMATCH。現在の RestoreGeneration レコードの妥当性と Command・Execution との一致は RESTORE_GENERATION_MISMATCH。該当箇所: command-result-authorization.ts:553。
- 報告（未検証）: 観察: サーバー時刻の不正、通常 Result の outbox expiry 到達、Lease 読み取り失敗、Lease の識別子・結合・generation・status・release・expiry の不一致は EXECUTION_MISMATCH。Cancel は期限判定の代わりに対応する RELEASED Lease と有効な releasedAt を要求する。通常 Result で Lease が見つからない場合、Task が READY または displayState 未定義で outbox expiry があれば例外的に通す。該当箇所: command-result-authorization.ts:263、:396、:614。
- 報告（未検証）: 観察: Session のレコード・runner 結合、CONNECTED／closedAt、generation は SESSION_MISMATCH。Runner の存在・識別子・owner および Claim assignee との一致は USER_MISMATCH、Runner status が REVOKED の場合は RUNNER_REVOKED。該当箇所: command-result-authorization.ts:733。
- 報告（未検証）: 観察: Owner の存在は USER_MISMATCH。RunnerBinding の存在・識別子・ACTIVE は RUNNER_BINDING_REVOKED。Repository の存在・識別子は REPOSITORY_MISMATCH、非 ACTIVE は REPOSITORY_DISABLED。RepositoryRunnerBinding の存在・識別子・ALLOWED は REPOSITORY_RUNNER_BINDING_REVOKED。該当箇所: command-result-authorization.ts:760。
- 報告（未検証）: 観察: Membership の存在・project・user、roleKey、ACTIVE／leftAt は MEMBERSHIP_REVOKED。Permission の存在・project・role・operation、および enabled は PERMISSION_REVOKED。該当箇所: command-result-authorization.ts:809。
- 報告（未検証）: 観察: Task version は result snapshot を優先し、なければ expected version を使う。指定されていれば一致または WAITING の safe-stop 例外を要求する。Queue version が指定された場合のみ最新 Queue を読み、そのレコード識別子、version、generation と期待 version を検査する。いずれも STATE_VERSION_MISMATCH。該当箇所: command-result-authorization.ts:422、:844。
- 報告（未検証）: テスト対応: tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:736 は stale generation・execution・session を、:867 は Claim を経由した最新 Execution を、:988 は create／replay の Lease 期限を、:1238 は transaction ごとの再読み取りと権限失効を検査する。:1257 は Membership のフィールド読み取り順と Permission 未照会を明示的に検査する。
- 報告（未検証）: テスト対応: tests/integration/awop-09-02-C1-result-replay-stale-guard.test.ts:523 は実 DB 上の generation・session・Runner・Membership・Permission・Repository 失効などを、:818 は最新 attempt が終端になった際の旧 Execution へのフォールバック防止を、:910 は Claim 世代の切替を検査する。tests/unit/awop-04-02-D0-active-controller-execution.test.ts:302 は Lease 期限境界、tests/unit/awop-09-22-c1/command-result-waiting-safe-stop.test.ts:84 は Task version の例外と Queue の厳格性を検査する。
- 報告（未検証）: 読み取り順序の注意: 最初の Project・Task・Claim・Generation・TaskRepository と、後段の Session・Runner・各 Binding・Repository はそれぞれ Promise.all で先行取得される。拒否理由はその後の検査順で決まり、最初の異常だけが返る。Owner と Membership は Binding／Repository の拒否判定より前に取得され、Permission は Membership の検査後、Queue は Permission と Task version の検査後に初めて取得される。条件分割や早期 return の移動は、クエリ発行の有無と複数異常時の理由の優先順位を変え得る。
- 報告（未検証）: 挙動上の注意: Claim と Lease のクエリは status／releasedAt で候補を先に絞る一方、Execution は status を絞らず最新 attempt を選ぶ。これらの絞り込みを移動すると、過去の候補へのフォールバックや Cancel の対象選択が変わり得る。また Lease delegate を取得できない場合は Lease ブロック自体を通過するため、delegate 不在と Lease レコード不在は同じ扱いではない。呼び出し側や本番構成は宣言された読み取り範囲外のため、delegate 不在が本番で起こり得るかは判断していない。
- 報告（未検証）: 未確認事項: 確認した重点テストだけでは、各複合条件の全フィールドを独立に不正化した場合、同時に複数条件が不正な場合の理由優先順位、Lease delegate 不在、Cancel の RELEASED Lease 分岐、各 Binding の個別失効について網羅性を確認できていない。これはテスト欠落の断定や実行結果ではなく、今回の静的調査における残余リスクである。
- 報告（未検証）: 要件との対応: requirements/05-local-runner.md:102 は Cancel 後の stale Result 拒否を、:139 と :143 は Result ごとの主体・対象・最新権限の確認、および切断前 Execution・失効 Runner の更新拒否を要求する。

## Follow-up

- なし
