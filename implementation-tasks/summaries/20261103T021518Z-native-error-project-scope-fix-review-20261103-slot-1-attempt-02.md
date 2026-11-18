# native-error-project-scope-fix-review-20261103 実行Summary

- Task: native-error-project-scope-fix-review-20261103
- Worker: slot-1
- Attempt: cde7ca41-f334-44b4-8d0e-d31c1fcae9c5
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-03T02:15:18.371Z

## 実行結果

候補の2つの production ファイルと4つのテストを live source と照合した。以前の specification-intent review の拒否マッピングは save と両 read で修正されている。確認した範囲では認可の弱体化は見つからなかったが、全ての間接的なエラーメタデータ利用と外部 Protocol parser の挙動は確認できていない。

## 変更Path

- なし

## 検証

- baseline.json 記載の6ファイルについて SHA-256 と live source 対 candidate の差分を確認: live source の6ファイルは baseline.json のハッシュと一致。読み取り専用レビューを実施。
- PROJECT_SCOPE_DENIED、旧 error factory・predicate、関連するエラーマッピングを検索: 直接参照を確認。実装・テスト・DB・API は実行していない。Coordinator による web typecheck とローカルテスト54件の成功は依頼文に記載された結果であり、独立再実行していない。

## Findings

- 報告（未検証）: 観察: candidate の src/control-server/persistence/specification-intent-review-repository.ts:398 と :971 は、発行済み Project Context であることを直接確認し、失敗時に従来の SPECIFICATION_INTENT_REVIEW_PROJECT_SCOPE_DENIED を返す。save は前者、readByOperation と readByRequest は後者を使い、DB アクセス前に拒否する。tests/unit/project-context.test.ts:142 に3操作の回帰テストがある。
- 報告（未検証）: 観察: candidate の src/control-server/persistence/project-context.ts:105 は凍結した発行済み token を WeakSet に登録し、:122 で検証する。差分はこの仕組みや Project ID の一致判定を変更せず、拒否メッセージと cause は固定値のままである。対象 Ticket の Context 不足・不一致時に Project ID や存在を開示しない条件に沿っている。
- 報告（未検証）: 観察: candidate の src/control-server/persistence/specification-intent-review-repository.ts:147 は入力の own data property を読み、accessor や descriptor 取得失敗を入力エラーに変換する。:398、:971 の Context 検査では例外の cause を業務上の結果判定に使わない。tests/unit/project-context.test.ts:168 は3操作の代表的な accessor が実行されず入力エラーとなることを確認している。各入力フィールドや Proxy の組み合わせを網羅するテストではない。
- 報告（未検証）: 観察: Project Scope エラーの公開メタデータは error.code と旧 family predicate から Error.cause に変わる。live の直接参照では specification-intent review が業務エラーへ変換していた箇所で、候補はこれを修正している。authorization/project-scope.ts:29 と analysis/change-set-draft-ingress-contract.ts:29 は定数値を共有し、runner-finalizer-command-queue.ts:691 と runner-transport/remote-cancel-transport.ts:234 は独自の reasonCode を生成している。変更されたテスト2件は cause を検証する。
- 報告（未検証）: 未解決: エラーを汎用的に受け取り code や名前を読む全ての間接経路について、呼び出し元から API 応答までの完全な照合はできていない。特に request/request-plan-control.ts:984 の repository エラー変換は確認したが、全 API 経路の結果は未検証。Protocol parser は指定された読み取り範囲外のため、ネストした未信頼入力の取り扱いも独立確認していない。
- 報告（未検証）: 提案: 専用テスト DB で tests/integration/awop-01-04-project-scope.test.ts と specification-intent review の関連 DB テストを実行し、異 Project の参照拒否、保存・両読み取りの Project 分離を確認する。API 経由でも Context 拒否の応答分類と Project ID の非開示を確認する。これらは今回未実施。

## Follow-up

- なし
