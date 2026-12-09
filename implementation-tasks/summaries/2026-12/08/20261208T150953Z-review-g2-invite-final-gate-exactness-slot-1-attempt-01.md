# review-g2-invite-final-gate-exactness 実行Summary

- Task: review-g2-invite-final-gate-exactness
- Worker: slot-1
- Attempt: 75c40fbb-b1fd-410c-a8c0-3a67d7317976
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:09:53.714Z

## 実行結果

両ゲートとも、実行成功が記録されたRust試験には旧試験の意味のある検証が少なくとも1点ずつ見当たらない。現時点では、どちらも条件付き撤去候補と判定できない。

## 変更Path

- なし

## 検証

- 未実行（検証結果の報告なし）

## Findings

- 報告（未検証）: awop-invite-production-composition.test.ts:127–169: 旧試験は発行した招待メールのTokenと配信された確認Codeを使い、同じ招待を受諾してMembership作成・InviteのACCEPTED・再利用拒否まで確認する。Rustのtests/support/invite_delivery.rs:125–184は実際に配信された材料と再発行を検証し、tests/browser_auth_http.rs:6730–6873は受諾と同時実行を検証するが、後者のTokenとCodeはDBへ直接用意されている。配信された材料を受諾入口へ渡して成功する結合の検証が最初の不足点。D3の20261208T093544Z-coordinator-rust-invite-delivery-ci.mdにはinvite_delivery_preserves_authorization_reissue_and_redactionが専用DBで1件成功・失敗0・skip 0と記録されるが、この結合を示すものではない。
- 報告（未検証）: acceptance-and-concurrency.test.ts:144–190: 旧試験は受諾Audit書き込み失敗時にロールバックに加え、エラー応答にProject ID、Token、Codeが含まれないことを確認する。Rustのtests/browser_auth_http.rs:6782–6827は同じ障害でHTTPサーバーエラーとInvite・Code・Membership・Auditの状態維持を検証するが、エラー応答本文の非開示は確認していない。これが最初の不足点。D2の20261208T083307Z-coordinator-rust-invite-acceptance-guards.mdにはcheck_invite_acceptanceを直接呼ぶ専用PostgreSQL試験1件成功と記録される。一括試験は招待通過後に別箇所で失敗しているため、一括試験全体の成功証拠ではない。
- 報告（未検証）: 候補の.github/workflows/ci.yml:483–484には両旧ゲートが残る。D3の記録は最終PRのRust必須DBジョブ成功まで旧招待ゲートを維持するよう明記する。上記不足の解消と、最終候補に対する必須CI成功が撤去判断の前提となる。
- 報告（未検証）: 要件requirements/02-project-access.md:54–61は確認Codeによる所有確認、受諾時の再検査、参加前のProject情報非開示、TokenとCodeの平文保護を定める。比較は指定されたローカル候補のファイルに基づくもので、patch v21のSHA-256と候補ツリーとの対応は確認できていない。

## Follow-up

- 配信済みToken・Codeを用いた受諾成功と、Audit失敗時の応答本文の非開示をそれぞれ検証し、最終候補の必須Rust DB CI成功を確認した後に再判定する。
