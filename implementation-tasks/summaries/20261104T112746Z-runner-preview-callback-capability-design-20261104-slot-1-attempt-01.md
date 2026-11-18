# runner-preview-callback-capability-design-20261104 実行Summary

- Task: runner-preview-callback-capability-design-20261104
- Worker: slot-1
- Attempt: 107982a3-7e40-4e1e-9a3c-5b7d577b6a52
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-04T11:27:46.300Z

## 実行結果

Preview 発行の callback capability は透明な wrapper と未送信判定を両立できます。ただし、任意の callback 変換 wrapper と既存の例外分類を変更なしに保証することはできません。信頼する scanner と wrapper の契約を明確にする必要があるため、受入条件をすべて満たす実装案としては確定できません。

## 変更Path

- なし

## 検証

- 指定範囲のソース、対象テスト、要件、引継ぎ Summary、および git diff / git show HEAD の読み取り: 実施。テスト、ファイル変更、外部接続は実施していません。

## Findings

- 報告（未検証）: 要件上、手動添付は内容表示とユーザー確認後に共有し、送信直前に本文・metadata を Secret scan する。検出または検査未完了時は送信しない（spec: requirements/09-interface-and-artifacts.md:218-224）。
- 報告（未検証）: 現行の src/artifacts/artifact-preview-share.ts:939-1034 は保存済み Preview の確認を要求する。直接 Composition は src/artifacts/artifact-secret-composition.ts:55-64,483-502 の公開接続と Composition オブジェクト同一性を使う。通常の構造的 adapter は別経路で、送信例外の分類にローカル Error 同一性を使う。公開接続は保存済み Preview の確認証明を要求しない。
- 報告（未検証）: HEAD の Preview は combined callback に通常の送信関数を渡し、失敗後は sending を解除する。HEAD の Composition は sendArtifact を通す。現行の Composition は通常 callback の返値を配送結果ではなく response と扱い、例外は配送不明とする。一方、直接接続では副作用のない plain data property による sender 不在のみ not-sent とし、復旧後の再試行を可能にする（src/artifacts/artifact-secret-composition.ts:346-408,483-502、src/artifacts/artifact-secret-send-retry.ts:292-314,427-431）。getter、proxy、送信呼出し後の例外は未送信の証明にならない。
- 報告（未検証）: 構造的 adapter の既存テスト tests/unit/awop-09-09-secret-scanner-composition.test.ts:231-294 は、送信例外後の再試行と、scanner が例外を包んだ場合の scan failure を期待する。同ファイル:300-409 は実 Composition の配送不明抑止、sender 不在からの復旧、偽の接続、getter の配送不明を確認する。配送不明後の再送許可という前者の期待は、今回の uncertain-delivery 保護と両立しないため変更が必要。
- 報告（未検証）: 最小反例: Preview が sender を f として渡し、wrapper が composition.scanAndSend(input, x => f(x)) を呼ぶと、Composition が受け取る関数は f と異なる。関数参照だけを鍵とする capability は変換後の関数から元の f を発見できない。これは透明な (...args) => composition.scanAndSend(...args) では発生しない。変換 wrapper の無変更互換と、未登録 callback が未送信を主張できないことは同時に保証できない。
- 報告（未検証）: 例外分類にも衝突がある。送信 callback が失敗した後、scanner がその例外を再送出した場合と新しい例外で包んだ場合は、callback 内の状態だけでは区別できない。Error identity を使わず両者をそれぞれ transport failure と scan failure に分類することはできない。安全な一律分類か明示的な結果契約に変更する必要がある。
- 報告（未検証）: 条件付き設計案: Preview は confirm ごとに公開 callback f を作り、モジュール非公開 WeakMap<Function, Capability> に登録する。Capability は invoke(input): Promise<{kind:'sent', response: unknown}|{kind:'not-sent'}|{kind:'unknown'}> を持ち、保存済み確認内容、寿命、一回限りの送信状態を閉包に保持する。Composition の scanAndSend(input, send) は実際に受け取った send で capability を照会し、見つかった場合のみ invoke の not-sent を sendArtifactWithOutcome に渡す。未登録 callback は従来どおり返値を response、例外を unknown とする。WeakMap は Error や結果の同一性を記録せず、確認済み操作を実行する callable capability を結び付ける。
- 報告（未検証）: Capability の invoke は transport 呼出し前に Preview の保存済み本文、全 metadata、confirmed、scanStatus を入力と照合し、同時・重複呼出しを拒否する。副作用のない descriptor の sender 不在だけ not-sent とする。getter、proxy、呼出し開始後の失敗、callback 完了前の scanner 早期 return は unknown として Preview を再送不可にする。confirm 終了時に capability を失効させ、遅延 callback を拒否する。成功は実際の送信完了と一致する receipt の双方を要求し、adapter の偽装結果だけを信用しない。
- 報告（未検証）: アクセス制御上、capability の発行は Preview の confirm 内に限定し、現在の connectArtifactPreviewComposition は削除する。任意コードが capability を発行・任意 transport に接続する公開 API は設けない。ただし callback を受け取る構造的 scanner 自体が信頼境界であり、悪意ある scanner は scan 前に f を呼べる。現行の自己申告 receipt と confirmed だけでは Secret scan の実施を証明できないため、敵対的 scanner まで防ぐには scanner が発行する検証可能な scan proof を追加するか、信頼済み scanner に adapter 契約を限定する必要がある。
- 報告（未検証）: 変換 wrapper を支援するには、例えば Preview が発行した capability を検証して同じ制約を保持する明示的な wrapPreviewSender(original, transform) 契約が必要。ただし transform に任意の送信権限を与えないこと、入力照合と一回制限を元 capability 側で行うことが前提。一般の x => f(x) を自動認識することはできない。公開 helper の必要性と scanner proof の設計は未確定。
- 報告（未検証）: 変更候補は src/artifacts/artifact-preview-share.ts、src/artifacts/artifact-secret-composition.ts、必要なら capability を非公開に共有する専用モジュール、および tests/unit/awop-09-09-secret-scanner-composition.test.ts。既存の unknown 後再試行テストを安全な抑止へ更新し、直接・透明 wrapper の sender 復旧、変換 wrapper の未登録時の安全な失敗、偽結果、改変本文、二重・遅延 callback、早期 return、getter、受理後例外を追加する。retry の既存契約は tests/unit/awop-09-09-secret-scanner-retry.test.ts と合わせて確認する。
- 報告（未検証）: 指定された実装範囲の検索では Preview constructor の本番利用は見つからず、src/runtime/remote-cancel-production-host.ts:834 には Composition の本番生成がある。下位 scanner の wrapper は tests/unit/awop-09-09-secret-scanner-retry.test.ts と tests/unit/awop-05-11-c2-task-transport.test.ts に存在するが、これらは Preview callback を変換する wrapper とは別契約である。

## Follow-up

- 構造的 Preview scanner を信頼済み adapter とするか、敵対的 scanner に対する scan proof を要求するかを決定する。
- callback を変換する wrapper には明示的な capability 転送契約を要求してよいか、また配送不明後の既存再試行テストを抑止へ変更してよいかを決定する。
