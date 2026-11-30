# refactor-web-map-parse-decisions-review 実行Summary

- Task: refactor-web-map-parse-decisions-review
- Worker: slot-1
- Attempt: fa357be2-d3f6-4ce2-82c8-24c9813b57b0
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-10-28T08:28:06.749Z

## 実行結果

指定された Map パーサー、関連呼出元、要件、既存テストを読み取りでレビューした。独立した判断軸が一つのガードに混在する保守上の指摘が2件ある。現時点の動作不具合とは断定していない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/app/project-maps/project-maps-logic.ts: 指定された SHA-256 12b5df6e0b4ea4f51fd7602c8df3358929290709cf4583a2b0a81d689277e325 と一致。
- テスト・ブラウザー検証: 契約に従い未実行。テストコードは静的に確認した。

## Findings

- 報告（未検証）: 保守性: src/app/project-maps/project-maps-logic.ts:651–656 は、選択 Repository の一覧所属、一覧が非空の場合の選択必須、要求 ID との一致、選択なし時の Draft／Map 不在、分析状態と Draft の対応、各 Map Version の Repository 一致を一つの OR に混在させている。これらは独立に変更される規則であり、例えば選択方法や Draft lifecycle の変更時に、別の Repository の Map を拒否する条件や要求対象との一致を誤って弱めるリスクがある。最小案は同じ位置で意味ごとのガードに分け、現在の左から右の順序と各短絡を維持すること。特に Draft はガード前にパース済みであり、失敗時は progress の読み取り・パースにも Map state の検証にも進まない。配列結合と some は先行ガードが成功した場合に限る。projectId の先行検証も維持する。根拠: requirements/08-maps.md の13.7は表示・解析対象を Repository 単位に限定し、project-maps-api.ts:326–334 は要求 ID を渡す。logic.test.ts:127–136 は別 Repository の Map 拒否、177–188 は Draft 状態の両方向を確認するが、要求 ID 不一致、一覧所属、複数失敗時の評価順序はこのパーサーのテストで明示されていない。
- 報告（未検証）: 保守性: src/app/project-maps/project-maps-logic.ts:878–887 は outcome の許容値、Project／Repository／Runner の要求 ID、taskId 不在、binding ID、analysisMode、readOnly を一つのガードに混在させている。開始結果の種類、対象識別、解析契約は独立に変わり得るため、例えば outcome 拡張時に要求対象照合や読み取り専用条件を見落とすリスクがある。同じ位置で outcome、各 identity、taskId 不在、binding、mode、readOnly の順に局所ガードへ整理できる。現在は左から右に短絡し、失敗後は後続フィールドと capabilities を読まない。成功時は analysisBindingId をガードと戻り値生成で計2回読み、input.repositoryId／runnerId は対応する比較時と戻り値生成時に読むため、その回数・順序を変更しない。readOwn は getter を実行せず descriptor を取得し、取得例外を undefined に変換する（同ファイル:348–356）。logic.test.ts:222–243 は RESUMABLE の成功を確認するが、このガードの失敗順や descriptor 読取順を直接保護していない。必要なら公開パーサー経由で複数不正条件と Proxy を使う最小限の characterization test を検討する。
- 報告（未検証）: 現状維持: project-maps-logic.ts:639、645、676–679 の各 enum 許容値チェックはそれぞれ同一の判断軸であり、演算子数だけを理由に指摘しない。661–665 は Map state ごとに root と Map 内容の組合せを対応付ける一つの状態不変条件であり、単なる混在とは扱わない。logic.test.ts:113–159 は CURRENT、DRAFT_NOT_CREATED、EMPTY の有効例を確認するが、各状態の不正な root／内容の組合せを網羅してはいない。
- 報告（未検証）: 対象範囲と限界: 指定された project-maps-logic.ts:550–700、850–920、隣接する入力読取処理、project-maps-api.ts の呼出元、tests/project-maps の関連箇所、requirements/08-maps.md および指定スキルを確認した。正式 Ticket・ADR や Protocol の正本は指定された範囲に含まれず、契約全体との一致は未確認。差分を対象としたレビューではないため、不要になった旧経路やファイル追加による肥大化は判定していない。

## Follow-up

- なし
