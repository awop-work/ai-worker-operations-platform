# cancel-terminal-outcomes-review-20261109 実行Summary

- Task: cancel-terminal-outcomes-review-20261109
- Worker: slot-1
- Attempt: b74cd8b9-609a-4e05-b6c1-1c2f4f48b02e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-08T19:07:23.554Z

## 実行結果

候補の4ファイルのbefore／after、関連する呼び出し経路、要件とテストを読み取り専用で照合した。任意のtransaction runnerに対する再試行と安全な診断に1件の条件付き不具合がある。実DBテストは実行していない。

## 変更Path

- なし

## 検証

- candidate.patchおよびmanifest記載の8スナップショットのSHA-256照合: すべて指定値と一致。候補は適用していない。
- テスト・実DB・ブラウザー検証: 指示に従い未実行。候補について成功したと判断できない。

## Findings

- 報告（未検証）: [P2] 任意のtransaction runnerがrollback Errorを別のErrorに包む、または同一attempt内でcallbackを複数回呼び、先のErrorを再送出すると、insert競合後の再試行が失われる。候補のafter/src/control-server/persistence/cancel-terminal-application-repository.ts:748-760は最後に生成したErrorとの参照同一性だけで自分のrollbackを認識し、不一致ならrunnerのErrorをそのまま送出する。beforeのinsert競合Errorはretryable属性を持っていたため、その属性を保持するwrapperでは再試行できたが、候補のErrorには属性がない。wrapperのメッセージにDB由来の詳細が含まれる場合、そのまま呼び出し元へ漏れる可能性もある。Prismaが実際にErrorを置換するという証拠はなく、問題は許容された任意runnerに対する条件付きのもの。各callbackのrollbackを確実に識別し、安全なエラーへ変換する方法と、包装・複数callback・無関係Errorを区別するテストが必要。
- 報告（未検証）: 既存の成功insert、同一applicationの再利用、異なるapplicationの拒否、入力検証、read失敗および非競合insert失敗の操作順は維持される。Repository内部のErrorのcode、field、retryableと型識別は除去されるが、調査範囲の利用側にその識別への依存は見つからなかった。insertのP2034、P2002、23505は結果値に変換され、更新されたterminal transactionは失敗をthrowして最大3回再試行する。read失敗は従来どおり安全な永続化エラーに変換され、insert競合としては再試行されない。
- 報告（未検証）: after/src/control-server/task-assignment/cancel-terminal-transaction.ts:240-250はReservation、Task、履歴、Auditの書き込み後に失敗結果を例外へ戻すため、通常のtransaction runnerではrollbackされる。Remote handoffとintegrated revertはいずれもtransaction内の呼び出しを維持し、Runner結果routeの認証・認可や公開応答の分岐に候補による変更は見られない。両production handoffの外側は同じ場所で自動3回再試行する構成ではなく、この点も候補前後で変わらない。
- 報告（未検証）: after/tests/unit/awop-07-12-r4-atomic-cancel-terminal.test.ts:158-228は3種類のinsert競合、再試行枯渇、非競合失敗と一部の生データ非露出を確認する。一方、無関係Errorのケースはcause文字列だけを使い、runnerがrollback Errorを包装・置換するケースや同一attempt中の複数callbackを検出できない。
- 報告（未検証）: after/tests/integration/awop-07-12-r4-atomic-cancel-terminal.test.ts:312-350は実transactionを使ってrepository所有の3回再試行を確認する設計だが、競合自体はDB操作の代わりに人工的にthrowされ、実DBの競合や失敗後のtransaction状態は検証しない。同:437-473はrepositoryの失敗結果をスタブし、先行するTask・Reservation・履歴・Audit書き込みのrollbackと件数を確認する設計であり、実際のinsert競合を通したrollbackではない。これらの実DB追加テストは未実行。

## Follow-up

- なし
