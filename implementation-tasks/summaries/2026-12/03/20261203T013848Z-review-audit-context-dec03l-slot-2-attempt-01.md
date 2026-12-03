# review-audit-context-dec03l 実行Summary

- Task: review-audit-context-dec03l
- Worker: slot-2
- Attempt: 42690be7-72f2-48e2-98fc-148a4469f13d
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T01:38:48.757Z

## 実行結果

固定版 26d9455 / 81a55d6 の通常追記・読取り経路を部分照合した。分類299組は再検討していない。両ファイルとも全入力制約とDB側の結果を確定する観測が不足するため、移植の同等性や製品上の不具合は断定できない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両固定commitを確認した。調査のみでテストは実行していない。
- git grep -n -E 'validateAudit(Context|EventContext|RecordContext)' 26d9455 -- src: event validatorの製品呼出元を確認した。generic validatorとrecord validatorの製品からの直接呼出は見つからなかった。

## Findings

- 報告（未検証）: 【audit-context.ts：観測】旧通常追記は src/control-server/audit/audit-event-contract.ts:583-618 から validateAuditEventContext を呼び、同関数は src/control-server/persistence/audit-context.ts:281-304 で共通 validator を event 指定で呼ぶ。旧実装は actorKind、actorId、発行済み projectContext、restoreGeneration、createdAt を必須とし、actorIdを1〜512 UTF-16単位で空白・制御文字・スラッシュなしに制限する。recordはさらに updatedAt が必須で createdAt 以上（同:168-185, 231-290）。既存試験 tests/unit/audit-context.test.ts:81-108 は bigint 3 の正規化と負値・安全整数超過の拒否、同:111-166 は必須項目欠落や未発行 project object を確認する。Rustの会員変更では crates/awop-control-plane/src/browser_member_removal.rs:161-187 が認証済みactor、generation、日時などを直接DBへ渡す。これらの具体的入力でDBが受理・拒否する範囲、特に actorId の境界と安全整数超過時の結果は未確認。generic・record validator に対応する製品経路も確認できず、単体APIの存在しないことだけを差異とは判定できない。
- 報告（未検証）: 【audit-event-contract.ts：観測】旧読取りは src/control-server/audit/audit-event-query.ts:505-551 で保存行を通常追記契約に再投入する。旧メタデータは最大32項目、キーはASCII英字で始まる最大64文字、値は有限数・真偽値・非空文字列を基本とし、機密キーや256 UTF-16単位超・ローカルパス風の文字列を伏せる（src/shared/structured-logging.ts:118-189）。さらに raw系キーと不正な bodyState を拒否し、Artifact削除成功には subjectId と一致する artifactId、DELETED、サイズ・digest・日時などを要求する（src/control-server/audit/audit-event-contract.ts:651-688, 712-818）。既存試験 tests/unit/audit-event-contract.test.ts:115-165 は raw・nested・body_state の拒否と secret の伏字、同:241-305 は削除成功の必須値と ATTACHED の拒否を確認する。Rust読取りは crates/awop-control-plane/src/browser_audit.rs:126-134, 243-271, 274-317 でDB関数の安全判定後にキー、文字列長、パスを検査し、失敗は同:88-99 の503となる。Rust追記の一例 crates/awop-control-plane/src/artifact_recovery.rs:207-267 は削除成功時に必要項目を組み立ててINSERTする。DB関数の実際の判定範囲と、欠落・不一致・不正日時・型などの保存行がDB制約を通り得るかは未確認であり、読取り差異を確定できない。

## Follow-up

- audit-context.ts：通常追記に到達する actorId の境界値、generation の上下限、日時と project binding について、固定版Rustの入力生成・DB制約・結果を対応付けて確認する。record context に製品上の対応経路があるかも確認する。
- audit-event-contract.ts：固定版のDBメタデータ安全関数とCHECK制約を確認し、旧契約が拒否する削除成功の項目欠落・artifactId不一致・不正日時、および機密キーの保存値について、到達可能な保存行とRust読取り結果を観測する。Provider permission の各項目・値・組合せも製品呼出元から照合する。
