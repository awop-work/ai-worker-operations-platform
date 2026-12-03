# parity-session-invite-full-matrix 実行Summary

- Task: parity-session-invite-full-matrix
- Worker: slot-2
- Attempt: e7fcd3c8-d5d1-4588-ab44-aaaff6915e9c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:31:47.132Z

## 実行結果

指定されたローカルの実コードを照合し、既知の空本文・resend以外に、確認コード同時発行時の競合応答と、未来の発行日時を持つ招待の受諾条件の差を確認した。全数判定には同時実行の実DB検証と、対象版・要件の確認が残る。

## 変更Path

- なし

## 検証

- 指定read_scope内のソース、CI設定、関連テストを読み取り: 実施。製品・テストの変更、テスト実行、外部接続は行っていない。

## Findings

- 報告（未検証）: 確認コードの同時発行でシリアライズ競合が起きた場合、旧HTTPはコード発行トランザクションの例外を503 INVITE_UNAVAILABLEに変換する一方、RustはSQLSTATE 40001または40P01を409 INVITE_CONFLICTに変換する。根拠: src/auth/invite-production-composition.ts:115、src/app/api/invites/[token]/confirmation-code/route-implementation.ts:242、crates/awop-control-plane/src/invite_issue.rs:150、crates/awop-control-plane/src/browser_invites.rs:59。競合が実際に生じるスケジュールは実DBで未検証。
- 報告（未検証）: 発行日時が現在より未来のPENDING招待は、旧HTTPの受諾判定が期限のみを見るのに対し、Rustはissued_at <= nowも要求する。時計ずれや既存データにその状態が存在する場合、旧HTTPは他の条件を満たせば受諾でき、Rustは404を返す。根拠: src/control-server/invite/invite-contract.ts:225、src/control-server/invite/invite-acceptance-mapping.ts:127、crates/awop-control-plane/src/invite_accept.rs:249。
- 報告（未検証）: 期限と取消し: 通常の招待は両実装とも7日間有効で、期限と同時刻以降は利用・取消しを拒否する。再発行は従前のPENDING招待を、有効期間内ならREVOKED、期限後ならEXPIREDにしてから新規作成する。根拠: src/control-server/persistence/invite-repository.ts:548、src/control-server/invite/invite-lifecycle.ts:434、crates/awop-control-plane/src/invite_issue.rs:56、crates/awop-control-plane/src/browser_invites.rs:327。
- 報告（未検証）: 同時発行: 通常発行は両実装とも既存PENDING招待を置き換えずにINSERTし、再発行は最新のPENDING招待を1件置き換える。旧実装はSerializable、RustはProject行ロックを用いるため、競合時の成功・エラーの組合せまで同一とは判定できない。根拠: src/control-server/invite/invite-lifecycle.ts:209、src/control-server/invite/invite-lifecycle.ts:384、crates/awop-control-plane/src/browser_invites.rs:129、crates/awop-control-plane/src/invite_issue.rs:54。
- 報告（未検証）: 確認コードの上限: 両実装は初回を含め最大4世代、各世代の有効期間10分、最大5回の検証を扱う。再発行は最新コードがPENDINGであることを要求し、期限が過ぎていてもまだPENDINGなら再発行できる。期限切れ検証後のEXPIREDや5回失敗後のEXHAUSTEDからは再発行できない。根拠: src/control-server/confirmation-code/confirmation-code-contract.ts:11、src/control-server/confirmation-code/confirmation-code-lifecycle.ts:375、src/control-server/persistence/confirmation-code-repository.ts:240、crates/awop-control-plane/src/invite_issue.rs:155、crates/awop-control-plane/src/invite_issue.rs:241、crates/awop-control-plane/src/invite_accept.rs:125。
- 報告（未検証）: 使用後の再試行: 受諾成功時は招待をACCEPTED、コードをCONSUMEDにする。再受諾は両実装ともPENDING招待でないため拒否され、再度Membershipを作成しない。根拠: src/control-server/invite/invite-acceptance.ts:274、src/control-server/invite/invite-acceptance.ts:319、crates/awop-control-plane/src/invite_accept.rs:249、crates/awop-control-plane/src/invite_accept.rs:297。
- 報告（未検証）: 観測したCI設定ではRustのrelease buildが実行され、HTTPルーターに招待ルートが接続されている。指定された版の識別子や配布済みバイナリと、この作業ツリーとの一致は確認できていない。根拠: .github/workflows/ci.yml:65、crates/awop-control-plane/src/http.rs:173。

## Follow-up

- 対象コミットまたは配布バイナリの識別子と、照合すべき要件・正式Ticketを提示するか、その読み取り範囲を指定する。
- 同時発行・取消し・受諾の競合について、専用Test DBで両HTTP実装の応答と永続状態を比較する。
