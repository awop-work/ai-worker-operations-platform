# review-g2-repository-setup-transaction-f9c1ecf 実行Summary

- Task: review-g2-repository-setup-transaction-f9c1ecf
- Worker: slot-2
- Attempt: 471eade0-d880-4c1f-87ec-cb8fbd9b053f
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T10:15:51.723Z

## 実行結果

旧 Critical gate の repository setup に関する書込失敗と並行認可を照合した。Rust の既存実行可能テストには通常の認可・逐次リプレイはあるが、対象となるロールバックと競合のアサーションは見当たらない。候補の変更も repository setup のテストを追加していない。

## 変更Path

- なし

## 検証

- 旧 revision 26d9455 の tests/integration/runner-repository-setup.test.ts を git show で確認: 対象ケースを確認。テストは実行していない。
- 基準 tree の識別と Rust src/tests の検索、基準と候補の対象テスト差分を確認: 基準 HEAD の tree は ce546746cb9762a0b8bcbb5063664283bc2466f5。候補は独立した Git worktree として識別できないため、指定ディレクトリのファイルを直接比較した。

## Findings

- 報告（未検証）: 根拠: requirements/05-local-runner.md:46、:141、:147 は失効時の利用停止、要求ごとの最新権限確認、Owner による Repository 実行許可を定める。
- 報告（未検証）: 旧 tests/integration/runner-repository-setup.test.ts@26d9455:129 の書込失敗: Repository binding の create を失敗させ、authorize が reject され、Project・Repository binding がともに存在しないことを確認する。Rust の runner_repository_setup.rs:143 以降は両書込を同一 transaction で実行するが、実際の後段書込失敗と両テーブルの rollback を検証する setup テストは未確認。
- 報告（未検証）: 旧同ファイル:134 の同時 authorize: 2 要求の少なくとも一方が 200、双方が 200 または 409、各 binding がちょうど 1 件、その後の 200 リプレイで DB 状態が不変であることを確認する。Rust の tests/browser_auth_http.rs:5732 付近は逐次 authorize/replay の応答一致のみで、同時要求・件数・DB 状態不変は未検証。
- 報告（未検証）: 旧同ファイル:143 の Runner 登録削除との競合: 削除成功後の replay が 401 で、存在する両 binding はすべて REVOKED と確認する。空集合も許容し、authorize の成否や特定の順序は要求しない。Rust の setup テストに対応する競合アサーションは未確認。自己登録解除の挙動は対象外として扱った。
- 報告（未検証）: 旧同ファイル:153 の membership exit 競合: exit transaction が membership を LEFT にした後、binding の失効処理と initial authorize を重ね、authorize が 403 または 409、後続 replay が 403、両 binding が空であることを確認する。Rust の setup テストに対応するアサーションは未確認。
- 報告（未検証）: 旧同ファイル:191 の credential revoke 競合: transaction 内の device 検証後に revoke を重ね、両操作完了後の replay が 401 で、その replay 前後の binding 状態が同一と確認する。元の setup が binding を作らないことや、revoke が先に完了することまでは証明しない。Rust の setup テストに対応するアサーションは未確認。
- 報告（未検証）: 対応する Rust の既存入口は tests/browser_auth_http.rs:117 の ignored PostgreSQL test session_http_matches_cookie_csrf_and_persisted_transition から check_lease_snapshot、check_lease_http を経由する同ファイル:5670 の check_device_repository_setup。通常作成・逐次 replay と revoked edge の再認可は確認するが、上記の障害・競合を含まない。候補との差分はこの setup helper を変更していない。

## Follow-up

- 既存の隔離 PostgreSQL fixture と HTTP router、SQL 状態照会を使い、Repository binding の対象行に限定した失敗 trigger を設けて両 binding の rollback を確認する。候補の tests/browser_auth_http.rs:1759 には失敗 trigger の既存例がある。
- 同 fixture の別接続 transaction と明示的な同期を用いて membership 更新や credential revoke との重なりを作り、旧テストが実際に保証する応答・両 binding 状態・replay 不変を確認する。同時 authorize は tokio の並行実行と DB 件数・状態照会で補う。Runner 削除競合は既存の削除入口を利用し、自己登録解除の検証には広げない。
- 追加検証時は ignored PostgreSQL test の専用 fixture と実行条件を満たし、skip を成功と扱わない。
