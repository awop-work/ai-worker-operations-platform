# runner-preview-unsent-outcome-v3-review-20261104 実行Summary

- Task: runner-preview-unsent-outcome-v3-review-20261104
- Worker: slot-1
- Attempt: bcc085cd-7cc2-4676-9b4f-984a7cb7d583
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T12:27:57.823Z

## 実行結果

読み取り専用で差分と主要な送信経路をレビューした。構造的 scanner による未検査送信と、callback を変換する wrapper の復旧不能な失敗を確認した。広範な既存差分と scanner・quarantine の全経路について安全性を網羅的に確定するには追加レビューが必要。

## 変更Path

- なし

## 検証

- 指定範囲のソース、テスト、要件、Summary および git diff/show HEAD の読み取り: 実施。テスト、ネットワーク、socket、Native 検証は契約に従い実行していない。

## Findings

- 報告（未検証）: 【重大・既存の信頼境界】src/artifacts/artifact-preview-share.ts:981-1023 の combined scanner は、scan 完了を検証する前に送信 callback を渡す。悪意ある構造的 scanner は受け取った input に scanStatus: PASSED を付けて callback を呼ぶだけで、Secret scan なしに transport を実行できる。receipt の照合は送信後であり、requirements/09-interface-and-artifacts.md:220-224 の送信直前検査・未完了時隔離を保証しない。公開 invokeArtifactPreviewSender も callback を持つコードから呼べる。HEAD にも同種の信頼前提があるため、新規回帰とは区別する。scanner を信頼済み adapter に限定するか、送信前に検証可能な scan proof を要求する設計が必要。
- 報告（未検証）: 【挙動差】src/artifacts/artifact-secret-composition.ts:391-395 は callback の同一性で capability を識別する。直接 Composition と元の callback を転送する透明 wrapper では sender 不在を not-sent と判断できるが、callback を包む wrapper では未登録扱いとなる。transport が実際には未送信でも配送不明となり、復旧後の再確認が拒否される。tests/unit/awop-09-09-secret-scanner-composition.test.ts:346-381 はこの差を fake で明示している。HEAD では失敗後に送信中状態を解除して再確認できた。安全側の変更だが完全な挙動同等ではなく、変換 wrapper の契約を明確化する必要がある。
- 報告（未検証）: 【観測】src/artifacts/artifact-preview-share.ts:981-1013 は保存済み本文の digest、サイズ、確認状態、全シリアライズ対象 metadata を照合し、実送信には保存済み内容を使う。pending・unknown・sent 後は再送を抑止し、finally で callback を失効させる。送信前に scanner が return した場合は sent を要求して失敗する。これらは敵対的 scanner の scan 実施証明にはならない。
- 報告（未検証）: 【観測】通常 callback の返値は response として扱い、例外は配送不明となる。発行済み callback のみ sender 不在を not-sent とでき、偽の結果オブジェクトだけではその分類を得られない。該当箇所で Error identity や sentinel による分岐は確認されなかった。
- 報告（未検証）: 【観測】invokeArtifactPreviewSender は src/artifacts/artifact-preview-share.ts:135-144 で WeakMap と capability 呼び出しを所有する関数であり、export-only の再エクスポートファイルではない。指定された artifacts の HEAD 差分に追加ファイルはない。
- 報告（未検証）: 【観測・制限】Composition は Preview を runtime import するが、Preview は Composition を直接 import していない。少なくともこの2モジュール間の直接循環はない。関連モジュール全体の間接循環と初期化安全性は網羅的に確定していない。
- 報告（未検証）: 【本番経路】src/runtime/remote-cancel-production-host.ts:834-845 は実 scanner を持つ Composition を作成し、src/transport/transport-session.ts:738-775 は自動 Artifact 送信に利用する。指定範囲の検索では Preview boundary の本番 constructor 呼び出しは見つからなかった。対象テストは fake queue・transport による証拠であり、実ネットワークや Native の検証ではない。
- 報告（未検証）: 【簡素さ】Preview の同じ transport 判定が readTransport と capability 内に重複し、delivery 状態、trusted フラグ、WeakMap、送信入力の再構築が絡む。安全上の条件は必要だが、判定の共通化や責務を明示した設計で重複を減らせる余地がある。全 thrown Error と scanner・quarantine の全状態を網羅して簡素さを確定したわけではない。

## Follow-up

- 構造的 scanner を信頼済みとする境界を明示するか、送信前の検証可能な scan proof を設計し、未検査 callback 呼び出しの回帰テストを追加する。
- 変換 wrapper での sender 復旧不能を許容するか決定し、必要なら安全な capability 転送契約を設計する。
- 指定範囲の残る scanner・quarantine・間接 import 経路と全 Error の挙動を継続レビューする。
