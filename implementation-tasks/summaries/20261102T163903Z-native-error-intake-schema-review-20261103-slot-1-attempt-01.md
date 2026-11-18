# native-error-intake-schema-review-20261103 実行Summary

- Task: native-error-intake-schema-review-20261103
- Worker: slot-1
- Attempt: f3bbbf54-29a5-48e8-a5b2-dfb88bce3750
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-02T16:39:03.927Z

## 実行結果

候補はRunnerの通常のintake経路で構造化された検証失敗を返しますが、公開Task Contractパーサーと永続化の既存呼び出し契約には診断情報の欠落が残ります。候補全体とDB動作の完全な検証には至っていません。

## 変更Path

- なし

## 検証

- 読み取り専用のdiff、rg、ファイル確認: ProtocolとControl Planeの主要候補、Runner adapter候補、関連テストおよび指定要件を現行ファイルと照合。テスト、DB、外部接続は実行していない。

## Findings

- 報告（未検証）: [P1] 公開Task Contractパーサーは依然としてcodeとfieldを失う。候補protocol/runner-api/task-contract-schema.ts:670-682のvalidateTaskContractはvalidateTaskContractResultの失敗をnative Errorへ変換する際、causeを付けない。特にSCOPE_CONFLICTではfieldがscopeであることもメッセージに含まれない。parseTaskContractおよびschema aliasも同じ経路を使う。現行protocol/tests/task-contract-schema.test.ts:42-48とControl Planeの現行tests/unit/task-contract-schema.test.ts:44-50はcode・fieldを直接利用しており、D0 Ticketは範囲矛盾とschema不備の項目単位Errorを要求する。コンストラクター互換性の免除だけでは、この挙動の喪失を正当化できない。安全な診断codeとfieldをthrowing APIでも保持し、直接パーサーを対象に検証する必要がある。
- 報告（未検証）: [P1] 永続化の入力エラーはmessageとcauseへ移されたが、既存の構造化フィールド利用には互換ではない。候補control-plane/src/control-server/persistence/task-contract-repository-input.ts:249-255およびtask-contract-version/store.ts:351-356はError自身のcode・fieldを設定しない。現行tests/integration/awop-03-04-task-contract-scope-evidence.test.ts:668-670はrepository.createのscope矛盾でerror.codeとerror.fieldを参照するが、候補テストはmessageとcauseの検査に変更されている。候補の早期入力検証では詳細がcauseに残る一方、既存呼び出し側はその形式を読まない。既存の項目別診断を維持するか、実際の利用側を移行して互換性を明示する必要がある。
- 報告（未検証）: 確認できた範囲では、Task Contractの必須項目、配列、scopeの重複・禁止範囲衝突、宣言Repositoryへの紐付け、intakeのprojectId・許可Repository・Evidence参照の判定は候補にも残る。Control PlaneのprojectId照合も残る。ただし、全入力の等価性を証明したものではない。
- 報告（未検証）: Runner候補のrequest-intake-conversation.ts:80-86は構造化失敗をSAFE_STOPPED用のcode・fieldへ変換し、Control Planeのsrc/control-server/request/request-conversation-history.ts:16-24はそのfieldを表示文に使用する。この経路については単にError messageを解析する設計ではない。
- 報告（未検証）: 候補のControl Plane unit testsは不正入力時にtransaction開始前であることをfake transactionで確認する。提示された成功結果は依頼文に記載されたもので、本レビューでは再実行していない。実DBでのRepository・EvidenceのProject所属確認、ロールバック、同一transactionでの仕様と影響解析の原子保存、競合やIPCは未検証。

## Follow-up

- 公開throwing parserおよび永続化境界の診断互換性を修正し、既存利用側のcode・fieldを確認するテストを残す。
- 最終候補に対し、D1の実DB統合検証と仕様・影響解析の片方失敗時のロールバックを実施し、結果を確認する。
