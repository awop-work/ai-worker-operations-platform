# runner-preview-unsent-outcome-review-20261104 実行Summary

- Task: runner-preview-unsent-outcome-review-20261104
- Worker: slot-1
- Attempt: 501d2811-d233-4c12-85f2-2a0b409db59c
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T11:05:25.439Z

## 実行結果

読み取り専用レビューで、公開された接続関数によるPreview確認境界の迂回、ラッパー経由の未送信復旧の互換性差、および構造的scanner利用時の重複送信リスクを確認しました。実ネットワーク・Native検証は実施していません。

## 変更Path

- なし

## 検証

- git diff HEAD -- src; git show HEAD:<対象ファイル>; 指定範囲のソース・テスト・要件の読み取り: 実施。テスト、ネットワーク、ソケット、Native操作は契約に従い未実行。既存差分は対象以外にも広範に存在するため、レビューは指定されたPreview、Composition、送信境界と直接利用経路に限定した。

## Findings

- 報告（未検証）: [P1] 公開接続によってPreviewの確認と一回限りの共有状態を迂回できる。src/artifacts/artifact-secret-composition.ts:58-64のconnectArtifactPreviewCompositionは、実Compositionの参照を持つ任意コードに接続関数を返す。呼び出し側は入力とobserveを直接供給でき、同ファイル:191-202のconfirmedは真偽値の検査にすぎないため、Previewの保存済み選択やsrc/artifacts/artifact-preview-share.ts:939-955のconfirm状態を経ず送信できる。Secret scan、scope認可、本文照合は残るが、ユーザー確認済みPreviewの証明にはならない。接続をPreview側だけが取得・実行できる設計にし、直接呼び出しを防ぐ必要がある。既存の公開scanAndSendも同様に確認済み入力を自己申告するため、信頼境界全体を合わせて確認すべきである。
- 報告（未検証）: [P2] Compositionを別オブジェクトで転送するscanner adapterでは、transport消失後の復旧が直接接続と異なる。src/artifacts/artifact-secret-composition.ts:55-64はオブジェクト同一性で接続を選ぶため、ラッパーはsrc/artifacts/artifact-preview-share.ts:974-990の汎用経路に入る。未設定時にそのsenderが例外を投げると、同Composition:401-408とartifact-secret-send-retry.ts:292-314は配信不明とし、復旧後の同一Artifact再送を抑止する。直接接続はcomposition.ts:483-497でplain data propertyの不在を未送信と判定し再試行できる。HEADでは送信例外を再試行しており、現在の安全側への変更も含め挙動は同等ではない。指定範囲のsrcにはPreview本体の本番構築・ラッパー利用は見つからず、実利用の影響は未確定。
- 報告（未検証）: [P2] 構造的scanner経路では配信不明後に同じPreviewを再送できる。src/artifacts/artifact-preview-share.ts:974-1008は任意scannerにsenderを渡し、送信後の例外でもsendingを解除する。tests/unit/awop-09-09-secret-scanner-composition.test.ts:231-259および:266-294は送信側が一度失敗した後に再度呼ばれることを示す。送信側が受領後に応答を失った場合は二重送信となり得る。これはHEADにも存在する経路であり、直接Compositionの配信不明抑止がすべてのadapterに適用されるわけではない。
- 報告（未検証）: 構造的scanAndSend adapterは渡されたsenderへ任意のtransportInputを渡せ、複数回呼び出せる。src/artifacts/artifact-preview-share.ts:976-992は送信前にその入力と元のscanInputの一致を検証せず、receiptは送信後に検査する。悪意あるadapterを信頼境界外とするなら、送信前の本文・metadata照合と一回限りの呼び出し制御が必要。これはHEADにもある挙動である。
- 報告（未検証）: 直接Composition経路では、artifact-secret-composition.ts:191-225が本文・metadata digestとconfirmedを検査し、:253-273がscopeを構成し、:293-303が送信直前に本文・metadataを照合する。artifact-secret-send-retry.ts:400-415は発行済みproofと再認可を確認し、:427-431は配信不明時に自動再送しない。検出・失敗時の隔離と偽造proof、認可変更のケースは指定されたunit testに存在するが、今回実行していない。
- 報告（未検証）: Error registryは削除されたが、src/artifacts/artifact-preview-share.ts:960-961,1006にはローカルErrorインスタンスの同一性による分岐が残る。構造的scannerがその例外を包むと分類が失われる。直接経路のWeakMap、transport descriptor検査、別の汎用経路と合わせ、単純化の目的に対して複雑さと経路差が残る。
- 報告（未検証）: 新しい循環依存はPreviewからCompositionの接続関数を、CompositionからPreviewのmetadata serializerを参照する。src/artifacts/artifact-secret-composition.ts:55の初期化時にはserializerを呼ばず、利用時に参照するため、静的な初期化順からは即時のTDZ障害は見当たらない。実行テストは未実施。
- 報告（未検証）: 本番側ではsrc/runtime/remote-cancel-production-host.ts:834-845がqueue付きscannerとCompositionを作り、RunnerTransportSessionへ渡す。src/transport/transport-session.ts:738-789はArtifact snapshotの認可・digest確認後にoutcome付き送信を使う。この構成にはPreview用repositoryIdが渡されておらず、指定範囲内にPreview本体の本番constructor呼び出しは見つからなかった。既存テストはfake queue、scanner、transportを含む局所証拠であり、実ネットワークやNativeの証拠ではない。

## Follow-up

- Preview接続の取得権限と確認済み選択の証明を設計し直し、直接呼び出しと構造的adapterの敵対的callbackを含む回帰検証を行う。
- ラッパー経由の未送信復旧と、配信不明時の再確認・再送方針を明確にし、直接接続と比較するテストを追加する。
