# migration-source-verdict-024 実行Summary

- Task: migration-source-verdict-024
- Worker: slot-1
- Attempt: 9843cf3e-b842-418c-9c12-b0c5a6d227af
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:51:51.831Z

## 実行結果

固定版 26d9455 と 81a55d6 をソース比較した。招待・メール・ロール変更の主要経路は確認できたが、15ファイルの全分岐と呼出元の照合は完了していないため、未確定箇所を保留とした。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit}; git rev-parse --verify 81a55d6^{commit}: 両固定コミットの存在を確認。git show / git grep による読み取り比較を実施。テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/authorization/project-scope-runner.ts:470 | 配布:crates/awop-control-plane/src/auth.rs:210、crates/awop-control-plane/src/claim_reservation.rs:241 | 旧はRunner・Session・現在Generation・Membership・権限・Repository Bindingを再読し不一致を拒否する。配布にSession比較と権限参照を確認したが、各Runner入口でBinding、失効、所有者を同時に再確認する証拠が未確認。呼出元からDB条件までの照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/authorization/project-scope.ts:368 | 配布:crates/awop-control-plane/src/auth.rs:196、crates/awop-control-plane/src/browser_roles.rs:95 | 旧はProject、Principal、Generation等を評価して共通の許可・拒否を返す。配布のproject_scope_matchesは定義と単体テストのみで本番呼出を確認できず、Browser側には別のDB認可がある。全入口の同等性と監査理由の扱いは未確認。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/authorization/role-permission-mutation.ts:716 | 配布:crates/awop-control-plane/src/browser_role_mutations.rs:113、crates/awop-control-plane/src/browser_role_mutations.rs:184 | 旧は追加Role、基本Role、退会を扱い、権限変更はFIXED_PERMISSIONSで拒否する。配布は追加Roleのversion更新と監査、基本Role変更を持つが、退会と最終Admin保護・競合時の副作用を呼出先まで未照合。
- 報告（未検証）: 4 | 保留 | 旧:src/control-server/authorization/role-permissions-contract.ts:10 | 配布:crates/awop-control-plane/src/browser_roles.rs:16、crates/awop-control-plane/src/browser_roles.rs:82 | 旧はRole・Operation・既定Matrix・Admin safety floorと入力検証を定義する。配布は9操作と固定Role判定を持つが、全Matrix値、旧データ、safety floor拒否の全分岐の一致は未確認。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/gate/human-gate-authorization.ts:346 | 配布:crates/awop-control-plane/src/human_gate_decision.rs:105、crates/awop-control-plane/src/human_gate_write.rs:85 | 配布の決定処理は現在Membershipと担当Approverを確認し、書込側は権限を参照する。旧のAssignment、Project一致、version不一致および拒否理由の全分岐との対応は未確認。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/invite/invite-acceptance-input.ts:228 | 配布:crates/awop-control-plane/src/invite_accept.rs:328 | 旧は受入入力とSessionを準備・検証する。配布はHTTP入力、CSRF、コードを検証するが、旧の正確な入力形状とSession期限・Generationの全検証条件の比較が必要。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/invite/invite-acceptance-mapping.ts:58 | 配布:crates/awop-control-plane/src/invite_accept.rs:108、crates/awop-control-plane/src/invite_accept.rs:250 | 旧は定時間比較、Invite・消費結果・Membership検証と監査入力を提供する。配布はコードDigest比較とInvite取得を行うが、旧の消費結果と返却レコードの全不変条件の対応は未確認。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/invite/invite-acceptance.ts:259 | 配布:crates/awop-control-plane/src/invite_accept.rs:209、crates/awop-control-plane/src/browser_invites.rs:39 | 旧は発行者の現Admin権限とコードを確認し、受入・Membership・監査をTransactionで実行する。コード拒否時は検証側の副作用をコミットし、消費後の競合や既存Memberはロールバックする。配布も拒否時にコード試行・監査をコミットし、既存Member時はTransactionをコミットしない。旧の消費後再検証と配布のロック・競合保証の同等性は未確認。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/invite/invite-contract.ts:7 | 配布:crates/awop-control-plane/src/browser_invites.rs:168、crates/awop-control-plane/src/invite_issue.rs:76 | 旧は7日間のTTL、状態遷移、Role・メール・Hash・versionを検証する。配布は7日間と保存レコードを検証するが、全状態遷移と入力条件の一致は未確認。
- 報告（未検証）: 10 | 保留 | 旧:src/control-server/invite/invite-lifecycle-input.ts:128 | 配布:crates/awop-control-plane/src/invite_issue.rs:39、crates/awop-control-plane/src/browser_invites.rs:299 | 旧は各Lifecycle操作の入力を準備する。配布には発行と取消versionの入力検証があるが、再発行・失効・Token操作の全入力形状の比較が必要。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/invite/invite-lifecycle-mapping.ts:59 | 配布:crates/awop-control-plane/src/browser_invites.rs:168、crates/awop-control-plane/src/invite_issue.rs:314 | 旧は公開View、監査Digest、認可結果を変換する。配布もViewと監査を生成するが、返却項目・監査情報と失敗時の不変条件の完全な対応は未確認。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/invite/invite-lifecycle.ts:384 | 配布:crates/awop-control-plane/src/invite_issue.rs:39、crates/awop-control-plane/src/browser_invites.rs:190 | 旧は発行・再発行・取消・辞退・失効・読取を持ち、発行と監査のコミット後にメールを送り、送信失敗でも作成済み状態が残る。配布も発行後に送信・配送監査を行い、再発行時は旧Pendingを失効または取消する。独立した期限切れ処理と全失敗分岐の呼出経路は未確認。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/invite/invite-mail-boundary.ts:100 | 配布:crates/awop-control-plane/src/invite_mail.rs:66、crates/awop-control-plane/src/browser_invites.rs:211 | 旧は許可OriginのURL、メール送信、秘密を含まない成功・失敗記録を扱い、記録失敗も配送失敗にする。配布はOrigin検証と送信後の成功・失敗監査を持つ。URL生成失敗時の記録と記録失敗時の副作用の全分岐は未確認。
- 報告（未検証）: 14 | 対応確認 | 旧:src/control-server/invite/mailpit-invite-mail-adapter.ts:4 | 配布:crates/awop-control-plane/src/invite_mail.rs:153、crates/awop-control-plane/src/main.rs:404 | localhostのHTTP原点に限定し、招待と確認コードをMailpitへ送り、非成功やID欠落を失敗にする。配布は10秒・リダイレクトなしで送信し、通常起動の設定から接続される。
- 報告（未検証）: 15 | 対応確認 | 旧:src/control-server/invite/resend-invite-mail-adapter.ts:12 | 配布:crates/awop-control-plane/src/invite_mail.rs:167、crates/awop-control-plane/src/main.rs:404 | APIキー形式を検証し固定Resend endpointへ招待・確認コードを送る。配布は応答ID、10秒、リダイレクト禁止、自動再試行なしと共通エラーを実装し、通常起動の設定から接続される。

## Follow-up

- 保留の各分岐について、固定版の呼出元からDB更新・失敗時のTransaction境界まで照合する。特にRunner Binding、旧権限データ、Human Gateの競合、招待の独立失効とメール記録失敗を確認する。
