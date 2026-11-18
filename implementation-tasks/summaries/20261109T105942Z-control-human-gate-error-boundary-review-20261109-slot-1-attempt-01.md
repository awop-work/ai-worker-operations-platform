# control-human-gate-error-boundary-review-20261109 実行Summary

- Task: control-human-gate-error-boundary-review-20261109
- Worker: slot-1
- Attempt: d1034c3d-b0b7-4d8e-a44f-c0056d03da71
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-09T10:59:42.662Z

## 実行結果

読み取り専用の調査で、再提出エラーの生成からトランザクション、HTTP 応答までを追跡した。通常の Repository 境界では結果型への変更が候補になるが、既存の transaction-bound 利用時の例外伝播と外側のロールバックを含めた完全な振る舞い維持は、この証拠だけでは確定できない。

## 変更Path

- なし

## 検証

- ソース、対象要件・Ticket、関連テストの読み取り: 実施。テスト、DB、ネットワークへのアクセスは契約に従い実行していない。

## Findings

- 報告（未検証）: 確認した要件: requirements/07-conflict-and-gates.md §12.4 は、差し戻しを未解決のまま保持し、条件を満たした後に同じ Gate を同じ承認者へ再提出すること、Task 完了だけで自動承認しないことを定める。implementation-tasks/07-conflict-and-gates/tickets/AWOP-07-07-C1-approver-resubmission.md は同一 Gate の履歴と承認後の再確認 Command を要求し、C2 の認可・競合は当該 Ticket の範囲外としている。
- 報告（未検証）: 確認した境界: src/control-server/persistence/human-gate-resubmission-repository.ts:63-79 は code を付加した Error を WeakSet に登録する factory と identity guard を持つ。prepare はトランザクション開始前に入力を検証し、内部では Gate、Evidence、認可、最新 Membership と Permission を再確認する。同ファイル:630-696 は Restore Generation の確認、期待 Version 付き updateMany、Decision 作成、Audit 追記を行い、通常構成では Serializable transaction 内で実行する。
- 報告（未検証）: 確認したエラー変換: 同 Repository の rethrow は発行済み Repository Error と Generation Fence Error をそのまま伝播し、P2002/P2034 を version conflict、その他を store unavailable に変換する。HTTP 側 src/app/api/projects/[projectId]/human-gates/route-serialization.ts:705-747 は例外の own data property code を読み、入力不正を 400、未差し戻し・Evidence 不足を state conflict 409、Version 競合を version conflict 409、保存先不通および未知の例外を 503 にする。Generation Fence Error は専用 case がないため現状 503 になる。コード値だけによる route 側の識別は、Repository の WeakSet による識別とは信頼性が異なる。
- 報告（未検証）: 提案: 通常の Repository 呼び出しについては、検証・事前条件の失敗を識別可能な結果値として明示的に返し、route がその結果を既存の各 HTTP 応答へ直接対応付ける方式を検討する。updateMany の count が 0 の場合も失敗結果にできるが、Decision または Audit の失敗はトランザクションから例外を伝播させてロールバックを維持し、P2002/P2034、Generation Fence、未知の障害の既存分類を保つ必要がある。任意の例外の message、name、code による新たな信頼判定は使わない。
- 報告（未検証）: 未解決: src/control-server/persistence/human-gate-resubmission-repository.ts:721-729 の transaction-bound adapter は呼び出し元の transaction を直接使用する。現在、Repository の失敗は例外として外側へ伝わるため、単純な失敗結果への置換は呼び出し元が結果を無視した場合の外側 transaction のロールバック挙動を変え得る。tests/integration/awop-08-09-c0-map-change-approval-version.test.ts:305-339 はこの adapter の成功利用を示すが、失敗時の外側 transaction の契約を十分には立証しない。さらに generation-fence.ts:9-25 自体も装飾 Error と factory を使用するため、refactor 全体でそれらを除去する場合は共有境界と利用側の移行設計が別途必要である。したがって、完全に振る舞いを保持する最小変更として確定できる案はまだない。
- 報告（未検証）: 既存の関連検証: tests/unit/awop-07-07-c1-approver-resubmission.test.ts は同一 Gate・承認者への再提出、Evidence、承認前の制約と再確認 Command を扱う。tests/unit/awop-09-04-c1-i1-human-gate-browser-api.test.ts は入力、route、シリアライズとプライバシーに関連する。実 DB の tests/integration/awop-09-04-c1-i1-human-gate-browser-api.test.ts は RETURN→RESUBMIT と Audit、tests/integration/awop-08-09-c0-map-change-approval-version.test.ts は transaction-bound の履歴、tests/integration/awop-07-07-c2-gate-auth-race.test.ts は判断操作の競合を扱う。最後の競合テストを再提出競合の証明とは扱えない。
- 報告（未検証）: 変更後に必要な未実行検証: 再提出の各失敗分類と偽装された例外、認可失効、stale Version、Generation Fence、Audit/Decision 失敗後の Gate・Decision・Audit の原子性、同時再提出、および transaction-bound 失敗時に外側の先行変更がどう扱われるかを確認する。実 DB テストは専用 Test DB で実行し、opt-in による skip を成功と扱わない。

## Follow-up

- transaction-bound Repository の失敗時に外側 transaction 全体のロールバックが必須か、呼び出し元の契約と合わせて確定する。
- 結果型への移行範囲と Generation Fence を含む共有境界の移行方針を確定したうえで、上記の focused test と専用 DB 検証を実施する。
