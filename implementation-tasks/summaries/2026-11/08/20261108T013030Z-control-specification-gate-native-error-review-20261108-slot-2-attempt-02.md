# control-specification-gate-native-error-review-20261108 実行Summary

- Task: control-specification-gate-native-error-review-20261108
- Worker: slot-2
- Attempt: 0837fd11-d696-4c8a-a0ec-dcaa9b9590be
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T01:30:30.127Z

## 実行結果

候補差分の読み取り専用レビューでは、適用を阻止すべき具体的な機能欠陥は確認できなかった。これは実装の受入れではない。実DB、ロールバック、Integrationの検証は残っている。

## 変更Path

- なし

## 検証

- shasum -a 256（候補、検証記録、比較記録、manifest対象ファイル）: 指定された4つの証拠ファイルのハッシュは契約と一致。現行の製品・テスト3ファイルはmanifestのbeforeと一致し、before／afterコピーも各manifestハッシュと一致した。
- validation.jsonの確認: 記録上、両版で更新済みassertionによるunit 17件、typecheck、lintが成功。実DBは未実行。このレビューではテストを再実行していない。
- requester-failure-comparison.jsonの確認: 両版各18件、Requester側の偽トランザクション失敗8シナリオ、実DB未実行と記録されている。JSONには各シナリオの入力・assertion・個別結果が含まれず、8件の具体的な網羅性や実DBのrollbackは確認できない。
- HTTP比較記録と直接route mapperの確認: 比較記録では5種類とも前後でHTTP 503とREQUEST_CONVERSATION_TRANSPORT_UNAVAILABLEが同じ。直接mapperのdefault分岐とも整合する。実HTTPテストは実行していない。

## Findings

- 報告（未検証）: 観察: 候補はRequesterとProject Adminの作成・再利用におけるproject／task照合、OPEN・closedAt・reasonの検査、history保持、versionによるCAS、P2002／P2034の競合分類、検証順序および保存処理を維持する。根拠: src/control-server/gate/specification-conflict-gate-repository.ts と candidate.patch。対象Ticketは真の競合のRequester判断とAdminへのエスカレーションを要求する。
- 報告（未検証）: 観察: トランザクション内のinvalid、missing、conflictは呼び出しごとに保持したnative Errorの参照一致で再throwされ、同名・同codeの依存先エラーは信頼されずstorage unavailableに変換される。callbackは失敗時にrejectし、catchは成功値を返さない。PrismaのP2002／P2034は引き続きstate conflictへ変換される。
- 報告（未検証）: 観察: repositoryのErrorは従来の専用nameと5種類のcodeを失い、メッセージは維持される。指定範囲の直接利用経路では削除されたcodeによる分岐は確認できなかった。route-support.tsのstableErrorCodeは従来のcodeを読み取れたが、conversationErrorResponseはいずれもdefaultの503に分類するため、比較記録に示されたHTTP status／bodyは変わらない。内部診断でnameやcodeを読む利用者には観測可能な変化があるが、指定範囲内で機能上の損失を示す消費者は確認できなかった。
- 報告（未検証）: 観察: 追加unitはAdmin側のP2034、依存先のlookalike、非公開エラー、Task不存在、history不正、JSON不正、stale versionを偽transactionで検査する。偽transactionのwrite回数は分岐の証拠であり、PostgreSQLの原子性、競合時のrollback、実Prisma例外や実HTTP経路の証明にはならない。

## Follow-up

- 別途、専用テストDBで候補のRequester／Admin作成・再利用、越境、version競合、失敗時rollbackを含む対象Integrationを実行し、実行結果を確認する。
- Requester側8失敗シナリオの個別入力とassertionが必要な場合は、そのテスト本体または詳細結果を提示する。
