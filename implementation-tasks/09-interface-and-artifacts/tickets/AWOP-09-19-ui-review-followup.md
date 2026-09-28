# AWOP-09-19: 利用画面レビューのFollow-up

- 状態：DONE
- 優先度：P1
- 見積もり：親Ticket（受入済みの実装とC44／C45のPR引渡しを集約）
- 対応要件：[09](../../../requirements/09-interface-and-artifacts.md) 14.1〜14.2、[04](../../../requirements/04-workflow.md) 7.3
- 依存：AWOP-09-18
- 所有Repository：`spec`、`awop-web`、`awop-control-plane`、`awop-runner`、`awop-protocol`（各子Ticketの所有範囲）

## 目的

利用者の2026-09-25レビューに沿い、利用者メニュー、概要、Task、承認、Project設定の用語・情報量・操作を見直し、複数状態を実画面で確認できるPreviewを整える。追加要望として、仕様がWeb提供を求める実装済み機能のうちUIに出ていないものを監査し、すべての不足を子Ticketへ分解して実装する。

## 対象

- [x] Project切り替えポップアップを画面内で表示し、サイドバーと利用者領域の冗長な見出しを除く
- [x] 概要は自分の担当Taskを優先し、RunnerとMapの表示位置・用語を整理する
- [x] Taskの概要、状態別詳細、コメントを初見でも読める用語にし、複数状態のPreviewを用意する
- [x] 承認の判断・差し戻し・担当変更を分かりやすくし、複数承認の切り替えを確認する
- [x] Project設定の状態、Role、Git設定操作、Runnerの本人向け導線を整理する
- [x] 仕様上Webで提供する実装済み利用機能と画面を全件照合し、不足を子Ticketで実装する。機械間APIや要件上UI対象外の情報は画面へ出さない
- [x] C12で抽出したRequest、Invite、メンバー管理、Baseline Map、Map表示、Workflow Graphの不足を子Ticketで実装・受け入れる
- [x] Chromeで発見したC1／C3の受入済み表示要件をAWOP-09-19 Group Branchへ反映する

## 対象外

- 配布形式をDMGへ変更すること。確定済みB-06の初期配布物は署名・公証済みVersion付きZIP
- 認可の緩和、Project外情報の表示、未検証配布物の有効化、架空の本番データ
- 承認判断をAIが無確認で送信すること

## 受け入れ条件

- [x] 1440px／768px／390pxでProject切り替えと利用者メニューが切れず、Keyboard／Focus／Escapeと画面遷移が機能する
- [x] 概要は本人担当Taskを正確に表示し、Project全体Taskへの導線を保つ
- [x] Taskと承認に内容あり・待機・失敗・複数件のPreviewがあり、用語と主要操作を確認できる
- [x] Git設定・承認変更はServerの権限とVersionを守り、失敗・競合・再試行が確認できる
- [x] Runnerの本人情報だけを適切な場所に表示し、配布の安全条件はUIの簡素化後もServer側で維持する
- [x] 子Ticketの受入と統合SnapshotのTest／Typecheck／Lint／Build、Chrome実画面、構造レビューを通す
- [x] Control Plane／Runnerの受入済み追補を現在の統合先との差分として検証し、各Repositoryのレビュー可能なPRへ引き渡す

## 子Ticket

- C1：サイドバーとProject切り替えの表示修正
- C2：本人識別・Task概要の表示契約
- C3：概要とTask表示の見直し
- C4：差し戻し・担当変更のServer契約
- C5：Project自動化設定の保存API
- C6：複数状態Preview Fixture
- C7：承認の判断・担当変更UI
- C8：本人Runnerの表示契約
- C9：Project設定と本人メニュー
- C9-R1：GitHub Repository連携画面Preview
- C10：Task個別の概要保存
- C11：Project自動化設定とFinalizer実行経路の接続
- C11-D1-R2：受入済みRunner Finalizer成果のGroup Branch実体化
- C12：実装済み利用機能のUI網羅監査
- C13：Request作成と自分の非公開Request一覧
- C14：Invite確認コード送信Browser API
- C15：Invite受諾・拒否画面
- C16：Projectメンバー・招待一覧Browser API
- C17：Projectメンバー・Role・招待管理画面
- C18：Baseline初期解析とDraft Browser API
- C19：Repository Map／Impact Map読取Browser API
- C20：Baseline Map・Repository Map・Impact Map画面
- C21：Task Workflow Graph画面
- C22：受入済みナビゲーション・画面文言の統合Branch反映
- C23：Project初期解析のTask相関を解消する
- C24：初期解析DraftのTaskなし確定とEvidence保存
- C25：初期解析のRunner配送Protocol契約
- C26：初期解析のRunner受領と冪等実行
- C27：初期解析のControl Plane本番配送
- C28：Control Plane標準Build Gateの復旧
- C29：依頼画面の切替とエラー文言
- C30：Project切替・依頼・MapのPreviewデータ
- C31：Task表示と手動検証からPRまでの要件整合
- C32：手動FinalizerのBrowser契約接続
- C33：Task前の初期解析用Local Repository Binding
- C34：未割当Human GateのBrowser Projection
- C35：Map画面の名称とError表示
- C36：Projectナビゲーションと本人メニュー
- C37：概要の進行中表示と利用者向け構成
- C38：Task一覧の検索・状態絞り込みと表示整理
- C39：Task詳細の進行情報・判断導線・作成済みPRリンク（D0〜D6）
- C40：Project設定の参加者と招待Modal
- C41：Request Preview smokeの一覧復帰確認
- C42：Control Plane統合Checkの回帰修正
- C43：手動Finalizer Previewの一括完了確認
- C44：Control Plane受入済み追補の統合先への適用
- C45：Runner受入済み追補の統合先への適用

## Group Branch

Canonical GroupはAWOP-09-19。仕様・WebのIntegration targetは`coordination/awop-09-18-workspace-redesign`、Control Planeは`coordination/awop-09-15-current-user-area`、Protocolは`main`、Runnerは`codex/runner-architecture`。Group Branchは5 Repositoryとも`coordination/awop-09-19-ui-review-followup`。開始Baseは仕様`c97260312efe858dbbb56c945c3eb6a2d0ea6bf4`、Web`bef664f7ed95cc3d418ec0531dbcceb269cf6f65`、Control Plane`a02d5faae0597fa7cfb1d22c73fd2fbcc937b093`、Protocol`d4ba57f64e0d057e99c746a0b7748aa3050a6fb6`、Runner`16e025f877c4f11c12aa864db0ce925fe8289d50`。

## Coordinator Acceptance

- 子Ticketの実装・個別受入は全件DONE。最終HeadはWeb `2e75372c40a8bf4bb4aa3f76c8183a15fdad1d8d`、Control Plane `5c0fac5198c4d1af88d1b20a63c6e10c95c2ab92`、Runner `d504025f930dc0f2d39140602061ed5107a9fc8d`、Protocol `651408ca9fe36cf158be96b40db8e14d7984f318`。四Repositoryの開始Baseから各Headまで`git diff --check`が成功した。
- Webは全ネストTest 174/174、Typecheck・Lint・Buildが成功。Chrome 1440px／768px／390pxでProject切り替え、利用者メニュー、Task／承認／Map、Keyboard／Focus／Escapeを子Ticket受入時に確認した。最後のWeb Head以降に画面Sourceの変更はない。利用者指示によりVoiceOver実確認は不要。
- Control Planeはcleanな最終Headで標準`npm run check`がexit 0。regular Test 1285 pass／0 fail／106 DB Gate skip、Architecture・Lint・Typecheck・Webpack Production BuildとRoute生成が成功した。必須DB境界は各子Ticketの専用`awop_test` Gateで別途確認済み。Runner最終HeadはTypecheck、対象37件、Unit 324件、Integration 41件、Build成功。Protocolは子Ticketの契約Testで受入済み。
- Wave構造レビューで見つけたRunner Finalizer成果のGroup Branch欠落はC11-D1-R2で修正し、Production HostからSession・Journal・配送までの呼出元と専用TestのGit tree実体を確認した。Control PlaneのTurbopack Build障害はC28のBuild script限定差分で解消した。最終Snapshotに新たなFollow-upを要する構造上の欠落は見つからなかった。

## 再監査（2026-09-27）

上記の受入記録は当時の確認履歴として残す。利用者の再指摘を受け、Web PR #12 Head `2e75372c` を隔離Previewで再確認した結果、C7の承認UI修正がPR差分に存在せず、C9にも未確認の対象・ACと未Commit差分が残ることを確認した。親の最終受入は成立しないためIN_PROGRESSへ戻す。その他の利用者の新しいUI指示と、Preview用Request／Mapデータ不足は別途Scopeを特定する。PR Headと作業ツリーを混同せず、子Ticketの実差分・AC・Validationを再確認するまで最終受入しない。

### 利用者の画面指摘との照合

判定対象はWeb PR #12 Head `2e75372c` の隔離Previewである。未CommitのGroup Branch作業ツリーは実装済みと数えない。「未確認」は本番APIへ接続した画面での断定を避ける意味とする。

| 画面 | 確認したこと | 判定 |
| --- | --- | --- |
| 共通 | 補助説明、英語の見出し、二重見出し、カード幅の差が複数画面に残る | 未反映 |
| サイドメニュー | `概要`リンクが残り、Project名はリンクではない。`依頼センター`・`マップ`の名称が残る | 未反映 |
| サイドメニュー | 利用者メニュー内で参加Projectを展開できるが、Previewは1 Projectのみで切り替え先を確認できない | Preview不足 |
| サイドメニュー | 本人Runner状態とLogoutは表示できる。Runnerを押して開く構成、取得導線の文言変更、実在する個人設定への導線はない | 一部反映 |
| 概要 | `あなたの対応`と`現在の作業`は別。件数の`件`、判断待ち文言、英語の承認名、内部工程が残る | 未反映 |
| 概要 | `現在の構成`には生の状態値とAI用語が残る | 未反映 |
| Task一覧 | 複数状態のTask Fixtureはあるが、生ID、依存／次の操作者／次の操作が表示され、検索・状態絞り込みはない | 一部反映 |
| Task詳細 | 概要とコメントはある。`順番 #2`、内部工程、別の競合・待機／実行環境と承認／操作状態、三つの手動Finalizerボタンが残る | 一部反映 |
| Task詳細 | 関連Taskはリンクでなく、一覧に戻る本文リンクもない。成果・確認記録はPRを中心に説明されない | 未反映 |
| Task詳細 | 統合確認とMap変更承認は本文中の大きなセクションであり、進行情報から開くModalではない。候補／Evidenceはradioで選択解除できない | 未反映 |
| 依頼 | `REQUEST INTAKE`と`依頼センター`が重複し、作成と自分の一覧はタブではない | 未反映 |
| 依頼 | `依頼を作成できません`と`依頼が見つかりません。状態が変わった可能性があります。`の組合せがSourceに残る | 未反映 |
| 依頼 | ローカルPreviewの一覧APIは取得Errorとなり、内容のある一覧・詳細を確認できない | Preview不足 |
| 承認 | 2件の切替Fixtureはあるが、旧見出し、`版 v1`、Evidence生ID、判断一覧、旧判断名がPR Headに残る | PR未反映・C7再開 |
| 承認 | 判断対象Taskはリンクでない。自分が判断するものと自分が待つものだけへの表示限定は、PR Headの画面とPreview応答から保証を確認できない | 未反映・境界未確認 |
| Map | Map画面は大きいError見出しと再試行だけになる。Preview ServerにはMap応答がなく内容を見られない | Preview不足 |
| Project設定 | 設定カテゴリ説明、作成時初期値、権限Matrix、現在のユーザー権限、Provider／Adapter項目が残る | 未反映 |
| Project設定 | 招待入力と招待一覧は本文に表示される。参加者の`+`から開くModalではない | 未反映 |
| Project設定 | Memberのナビゲーションと直接画面にも設定が表示される。Admin限定要件と異なる | 未反映 |

要件側は`requirements/09-interface-and-artifacts.md` 14.1でProject設定をAdmin限定、14.2で権限Matrixと現在権限一覧を非表示、Provider／AdapterのProject許可を廃止済み。一方、同14.2には内部工程とQueue順序の表示が残り、今回の利用者指示と食い違う。初期の作業群とHuman Gate、手動統合、AI CLIと固定Roleの機能変更はAWOP-09-21の子Ticketと重複するため、その依存を保ったうえで画面修正のScopeを決める。

## 再受入（2026-09-28）

C1〜C43と分割子Ticketを含むAWOP-09-19の子Ticket全67件がDONE。C7承認画面、C9 Project設定、C29〜C40の不足画面・契約、C41〜C43の統合回帰を個別に受け入れた。Control Planeの標準Testは1420件中1311 pass／0 fail／109 DB Gate skip、Architecture・Lint・Typecheck・Buildが成功し、DB境界は各子Ticketの専用Gateで確認済み。Webは全`preview:check`を隔離Chromeで実行し、Request・Map・設定・Task・Finalizerを含む画面遷移、390pxのKeyboard操作、Finalizerの一度のPOSTからDraft PR完了・再実行防止まで成功した。C43 WorkerのTypecheck・Lint・Build・対象Testも成功。Runner・Protocolは各子Ticketの契約／実行Testで受入済み。受入対象の仕様・四Runtime RepositoryについてGroup Branchの開始BaseからHeadまでの差分検査が成功した。仕様Repository全体の差分検査に残る`ui-ux-pro-max`の空白は本Ticket外の導入済みSkillに属し、AWOP-09-19の文書範囲では差分検査が成功した。新規の構造上の欠落は各子Ticketの境界Reviewと統合Gateで確認されていない。

## PR引渡しの追補（2026-09-28）

上記の再受入は旧Group Branch上の機能・検証の記録として維持する。仕様PR #200、Web PR #13、Protocol PR #9は作成済み。Control Plane PR #102とRunner PR #38のMerge後に受け入れた追加変更は、旧Group Branchのままでは現在の各Repositoryの構成と異なり、レビュー可能な差分にならない。C44／C45で受入済みの挙動を現在の構成に適用し、差分と検証を確認してPRを作るまで親TicketはIN_PROGRESSとする。PR統合先は`develop`があれば`develop`、なければ`main`。確認時点でWeb／Control Planeは`develop`、仕様／Runner／Protocolは`main`を使う。いずれの統合先にも直接Commit・Mergeしない。

## PR引渡し完了（2026-09-28）

C44とC45を受け入れた。Control Planeは[PR #106](https://github.com/awop-work/awop-control-plane/pull/106)を`develop`向けに作成し、通常CheckとCritical database gatesが成功した。Runnerは[PR #39](https://github.com/awop-work/awop-runner/pull/39)を`main`向けに作成し、CIが成功した。既存の仕様[PR #200](https://github.com/awop-work/ai-worker-operations-platform/pull/200)、Web[PR #13](https://github.com/awop-work/awop-web/pull/13)、Protocol[PR #9](https://github.com/awop-work/awop-protocol/pull/9)と合わせ、5 Repositoryのレビュー可能なPRを引き渡した。いずれもReady for reviewで競合はない。PRのMergeは本Ticketの完了条件に含めず、実施していない。
