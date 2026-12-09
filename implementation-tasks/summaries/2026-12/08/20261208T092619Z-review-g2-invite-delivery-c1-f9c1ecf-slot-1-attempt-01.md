# review-g2-invite-delivery-c1-f9c1ecf 実行Summary

- Task: review-g2-invite-delivery-c1-f9c1ecf
- Worker: slot-1
- Attempt: 2c0f22ca-12ba-4a85-b6b2-f3b1e11a1bbf
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:26:19.501Z

## 実行結果

旧ゲートの条件とRustの実装・既存試験を静的に照合した。受諾の一部とメール内容の単体試験は対応するが、配信を含むDB経路は未検証。既存のRust注入点は具体型のメールアダプターに限られ、外部接続なしで成功・失敗を制御できる送信注入境界は確認できなかったため、指定条件だけでは旧ゲートの置換を提案できない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD HEAD^{tree}: 固定コピーのHEAD 3b8ce9681b0e376e10e9998071073d170d0bdc92、tree ce546746cb9762a0b8bcbb5063664283bc2466f5を確認。テスト・CIは依頼に従い実行していない。

## Findings

- 報告（未検証）: 前提: 判定はソースと試験の静的照合であり、Rust試験が実行成功したという意味ではない。旧試験は [.github/workflows/ci.yml]([local path omitted] のcritical database gateに残っている。
- 報告（未検証）: 対応済みの試験条件: 受諾成功、同時再利用の拒否、membershipと招待・確認コードの状態、および既存メンバー拒否時の状態維持は、旧 [awop-invite-production-composition.test.ts]([local path omitted] と同ファイル260行、Rust [browser_auth_http.rs]([local path omitted]
- 報告（未検証）: 対応済みの単体試験条件: Rust [invite_mail.rs]([local path omitted] は招待文・確認コード文、宛先とURL検証、プロバイダー応答判定を検査する。旧 [試験127行]([local path omitted] の、発行応答に平文tokenがなく、送信URLに発行tokenが使われるという接続全体の検査には相当しない。
- 報告（未検証）: 要検証: 期限前提と副作用。旧 [試験84行]([local path omitted] は不存在・token不一致・非PENDING・期限ちょうどでissue/reissueを拒否し、発行・監査・送信なしを検査する。Rust [invite_issue.rs]([local path omitted]
- 報告（未検証）: 要検証: 確認コード配信失敗からの再発行。旧 [試験172行]([local path omitted] は初回送信失敗後、異なるコードへの再発行、generation 1のREVOKEDとgeneration 2のPENDING、監査を検査する。Rust [invite_issue.rs]([local path omitted] は送信前に状態を再確認するが、この失敗・再発行連鎖の既存試験は確認できなかった。招待自体の再発行についても同 [invite_issue.rs:56]([local path omitted] の旧PENDING失効を発行経路から検証する必要がある。
- 報告（未検証）: 要検証: 発行認可・失敗監査・非開示。旧 [試験233行]([local path omitted] は非管理者の送信ゼロ、管理者の配信失敗、応答のprovider詳細非開示、FAILED監査を検査し、同165行・226行は監査へのtoken・code非開示とSENT等を検査する。Rust [invite_issue.rs]([local path omitted] [browser_invites.rs:204]([local path omitted] に対応実装はあるが、Rust [browser_auth_http.rs:3188]([local path omitted] の拒否試験は一覧GETであり、発行POSTの送信ゼロを証明しない。
- 報告（未検証）: 実装・試験境界の差: 旧試験は [旧試験132行]([local path omitted] のmailAdapterに収集器や失敗を注入できる。Rust [browser.rs]([local path omitted] のwith_invite_mailは具体的なInviteMailAdapterを受け、同adapterは [invite_mail.rs:35]([local path omitted] のHTTP clientとproviderを保持し、[同191行]([local path omitted] でHTTP送信する。したがって既存の注入点だけで無接続の成功・失敗を切り替えられるとは言えない。
- 報告（未検証）: 提案・試験入口: 既存の隔離PostgreSQL用 [browser_auth_http.rs:57]([local path omitted] のBrowserState・session・確認コード鍵と、[同114行]([local path omitted] のignored DB試験入口を再利用する。合成admin・非admin・招待先、期限ちょうどのPENDING招待、失敗後に成功する送信結果列、メモリ内の送信収集器をfixtureとし、POST発行→確認コード発行・再発行→受諾、DB状態とsafe_metadataを照合する。送信結果列と収集器には、既存の具体型注入を差し替え可能にする最小限の追加境界が前提となる。期限切れ等はDB fixtureだけでも確認可能だが、送信ゼロの観測には同境界が必要。DB試験はignoredのため、置換判断には専用DBで明示実行されるCIゲートとskipなしの結果が必要。

## Follow-up

- 無接続の配信成功・失敗試験を可能にする最小の送信注入境界の追加を、別途実装範囲として扱うか判断してください。
- 旧ゲートの撤去は、上記の未確認条件を隔離PostgreSQLの必須CI試験で満たした後に判断してください。
