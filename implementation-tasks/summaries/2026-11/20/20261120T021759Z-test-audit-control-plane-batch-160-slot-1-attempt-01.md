# test-audit-control-plane-batch-160 実行Summary

- Task: test-audit-control-plane-batch-160
- Worker: slot-1
- Attempt: d14274e4-9e4f-4d82-8b16-3003bc15ed39
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:17:59.267Z

## 実行結果

静的監査: test宣言はトップレベル11か所、動的subtest宣言1か所。成功経路で登録されるのは親11件＋子22件＝計33件（子を含まないトップレベル11件）。主分類は A 27、B 5、U 1、C/D/E/F 0。親1件は子の実行コンテナなのでU。Bは重要な結果部分の重複であり、同じテスト内のprivateなイベント順序assertionは別途C相当。実行状態と価値分類は重なり得るが、実行結果は未確認。基準コミット926772ffe2e8b13644de942190671860012db6c7からの後続変更を示す証拠は得ていないが、HEAD自体は検証していない。

## 変更Path

- なし

## 検証

- 静的調査: 対象test、package.json、tsconfig、CI workflow、compiled test runner、関連要件を読取: 完了。テスト・コマンド実行、外部接続、ファイル変更は行っていない。CIの実行成功および現在HEADの実測は未確認。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:18-39 のcheckはPRと手動起動で npm run check、package.json:43-45,51-53 がcompiled testを起動。tsconfig.control-plane-tests.json:69は両対象を含み、scripts/quality/run-compiled-tests.ts:44-60,80-85,98-125で発見・実行。scripts/quality/database-gate-test-paths.ts:11-13,126-151の除外はintegrationのみ。条件付きskipは対象ファイルに見当たらない。CI設定上の対象という静的結論であり、CI成功や実際の実行を意味しない。
- 報告（未検証）: branch = tests/unit/awop-repository-branch-verification.test.ts。branch:10 A: 匿名リクエストの正確なrepository/URL-encoded branch、GET、redirect拒否、credential非送信、signal、取得snapshotを検査。セキュリティ境界と成功結果をまとめて検出。
- 報告（未検証）: branch:29 A: repository 404とbranch 404の別コードとリクエスト回数を同一テストで検査。
- 報告（未検証）: branch:46 A: repository側301/403/429/500、別repository名、空/非文字列default branch、不正JSON、network例外、branch名不一致、commit欠落/不正SHA/39桁を全てunavailableにする複数assertion。各ループは別テスト登録ではない。
- 報告（未検証）: branch:68 A: 非GitHub URL、query付きGitHub URL、不正な別host URLを拒否しnetwork requestが0件であることを確認。3値は単一test内の反復。
- 報告（未検証）: branch:80 A: 認証付きprivate repositoryのAuthorization、redirect拒否、2回のfetchとsecretを含まない成功snapshot。
- 報告（未検証）: branch:95 A: 匿名private response、認証401/403/404、rate-limit 403、改行を含む無効credentialの拒否とfetch 0件を1ケースで検査。3 statusは単一test内の反復。
- 報告（未検証）: branch:106 U: 親testはbranch:124の22 subtestを登録・awaitするコンテナであり、独立した製品assertionはない。親を削除すると子も消えるため、それ自体を不要と判断しない。
- 報告（未検証）: branch:109-124 の子生成は phase=[repository,branch] × scenario=[anonymous 401, authenticated 401, anonymous 403 missing remaining, anonymous 403 zero remaining, anonymous 403 nonzero remaining, authenticated 403 missing remaining, authenticated 403 zero remaining, authenticated 403 nonzero remaining, authenticated 403 noncanonical zero remaining, anonymous 404, authenticated 404]＝22。全子はbranch:165-166でphase/statusに応じた出力、branch:132-145でHTTP構成、branch:167-179でresponse status/header/jsonの読み出し順と回数を検査。後者はprivate実装詳細のC相当で、主分類A/Bと重なる。
- 報告（未検証）: branch:124 repository: anonymous 401 — A: 匿名repository 401がinaccessible。
- 報告（未検証）: branch:124 repository: authenticated 401 — B: branch:95の認証repository 401と同入力・同結果。event順序は重複でなくC相当。
- 報告（未検証）: branch:124 repository: anonymous 403 missing remaining — B: branch:46の匿名repository 403、headerなしと同入力・unavailable。event順序はC相当。
- 報告（未検証）: branch:124 repository: anonymous 403 zero remaining — A: 匿名403でrate-limit headerが0の場合もunavailable。
- 報告（未検証）: branch:124 repository: anonymous 403 nonzero remaining — A: 匿名403でrate-limit headerが非0の場合もunavailable。
- 報告（未検証）: branch:124 repository: authenticated 403 missing remaining — A: 認証403で残数なしはinaccessible。
- 報告（未検証）: branch:124 repository: authenticated 403 zero remaining — B: branch:95の認証repository 403・残数0と同入力・unavailable。event順序はC相当。
- 報告（未検証）: branch:124 repository: authenticated 403 nonzero remaining — A: 認証403・残数1はinaccessible。
- 報告（未検証）: branch:124 repository: authenticated 403 noncanonical zero remaining — A: 認証403・残数文字列00はinaccessibleで、厳密なheader値境界を区別。値00の外部仕様上の必要性は未確認。
- 報告（未検証）: branch:124 repository: anonymous 404 — B: branch:29の匿名repository 404と同入力・inaccessible。event順序はC相当。
- 報告（未検証）: branch:124 repository: authenticated 404 — B: branch:95の認証repository 404と同入力・inaccessible。event順序はC相当。
- 報告（未検証）: branch:124 branch: anonymous 401 — A: repository成功後の匿名branch 401がinaccessible。
- 報告（未検証）: branch:124 branch: authenticated 401 — A: repository成功後の認証branch 401がinaccessible。
- 報告（未検証）: branch:124 branch: anonymous 403 missing remaining — A: repository成功後の匿名branch 403・残数なしがunavailable。
- 報告（未検証）: branch:124 branch: anonymous 403 zero remaining — A: repository成功後の匿名branch 403・残数0がunavailable。
- 報告（未検証）: branch:124 branch: anonymous 403 nonzero remaining — A: repository成功後の匿名branch 403・残数1がunavailable。
- 報告（未検証）: branch:124 branch: authenticated 403 missing remaining — A: repository成功後の認証branch 403・残数なしがinaccessible。
- 報告（未検証）: branch:124 branch: authenticated 403 zero remaining — A: repository成功後の認証branch 403・残数0がunavailable。
- 報告（未検証）: branch:124 branch: authenticated 403 nonzero remaining — A: repository成功後の認証branch 403・残数1がinaccessible。
- 報告（未検証）: branch:124 branch: authenticated 403 noncanonical zero remaining — A: repository成功後の認証branch 403・残数00がinaccessible。値00の外部仕様上の必要性は未確認。
- 報告（未検証）: branch:124 branch: anonymous 404 — A: branch 404をbase-branch-not-foundにするが、branch:29にも同じ結果部分がある。ここでは共通HTTP request構成とphase別の挙動を併せて検査するためAとした。
- 報告（未検証）: branch:124 branch: authenticated 404 — A: 認証時もbranch 404がbase-branch-not-foundとなる。
- 報告（未検証）: mail = tests/unit/awop-resend-invite-mail.test.ts。mail:15 A: 招待・確認コードの2送信についてprovider endpoint、method、redirect、signal、認証、bodyの限定field、宛先、URL/code、project情報と招待tokenの不混入を検査。spec requirements/02-project-access.md:56-60がメール所有確認と参加前のProject名非開示を要求。
- 報告（未検証）: mail:55 A: 空、不正prefix、改行入り、改行だけの4 credential値で設定拒否。request未送信はconstructor時のthrowからの推論であり、fetch spyによる直接assertionではない。
- 報告（未検証）: mail:64 A: 401、429、不正なJSON成功、非JSON成功、network例外の5入力についてprovider情報を含まない固定エラーをassert。全て単一test内のループ。
- 報告（未検証）: mail:84 A: 明示filenameなしの非有効化、空/親directory/絶対path/不存在の拒否、有効credential fileでの確認コード送信、無効なfile内容の拒否。4 filenameは単一test内のループで、一時file利用は実ファイル境界だが同一保証を代替するunit testは確認できずEにはしない。
- 報告（未検証）: 分類にあたって同じファイル内の重複以外は、tests/unit/awop-09-19-c5-automation-settings-api.test.ts:592-615なども確認したが、route結果のみでadapterの正確な出力・request境界を全て代替しない。Aは現時点で確認した重要な検出を示し、repository全体での絶対的な唯一性の証明ではない。Fは互換性・動的参照を含む廃止の証拠がなく、Dは未実行や無効assertionを裏付けられないため割り当てない。

## Follow-up

- なし
