# native-error-cp-analysis-audit-20261102 実行Summary

- Task: native-error-cp-analysis-audit-20261102
- Worker: slot-2
- Attempt: 406a8a48-b46c-4fe5-bff4-c900384ece7a
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T18:07:28.640Z

## 実行結果

8系統を調査した結果、Map Node lifecycle は code の実利用があるため、既存の安全なメッセージだけを持つ Error へ直接置換できない。他の7系統は置換候補だが、すべての呼出経路と汎用正規化を入口から応答・DB変更まで追跡し切れていないため、安全な置換と確定しない。ファイル変更およびテスト実行は行っていない。

## 変更Path

- なし

## 検証

- shasum -a 256 <指定された8ファイル>: 各ファイルのSHA256を取得。値はfindingsに記載。
- rg による対象factory・guard・code・field・catch・呼出元の検索: 名前付きguardの本番呼出は検索範囲で見つからず、lifecycleのcodeを使う本番分岐を確認。全汎用境界の到達可能性は未完了。
- テスト実行: 契約上の禁止に従い未実行。

## Findings

- 報告（未検証）: 共通の事実: 8系統はいずれも src/shared/error-family.ts の defineErrorFamily を使い、発行した Error を WeakSet に登録して guard の識別に使用する。7系統は固定メッセージ表を code で選択して code と field を付与し、task-impact-workflow は field を持たず、baseline-map-draft は単一メッセージと固定 code を付与する。各factoryの本番生成呼出はそれぞれのファイル内の fail にある。guard未使用だけでは code や field が未使用とは判断できない。
- 報告（未検証）: incremental-analysis.ts: SHA256 2c6b3807b9855ea885fa458eca05da844ff40041cf07f3e6d4bb20567777b8f2。:36-56 の4種類の固定メッセージと code・field を :113-116 の fail が発行する。:217-221 は別系統 GenericAnalyzerError のみを scope invalid に変換し、その他は再throwする。判定は直接置換候補、最終確認待ち。tests/unit/awop-08-07-c0-incremental-analysis.test.ts:120-125 は guard と code を検査し、Remote統合前に analyzer を呼ばないことも確認するため、メッセージと副作用の検査へ更新する。
- 報告（未検証）: map-node-rename-merge-split.ts: SHA256 dd11fb93c3c47466260c9e19b3b9d1c4d46f5ff3c39d70c6cb3943f3ad7c27dd。:41-66 の7種類の固定メッセージと code・field を :150-154 が発行する。この系統自体は直接置換候補、最終確認待ち。一方 :376-384 は下流の lifecycle error の code により identity changed と一般入力不正を区別する。tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts:53-58 の guard・code 検査を、異なる失敗の安全なメッセージと分類結果を検査する形に更新する。
- 報告（未検証）: map-node-lifecycle.ts: SHA256 9b397deed459f903b34e839ca87935072db11a9611dc2209eb7a6aeca9922458。:34-55 の5種類の固定メッセージと code・field を :128-132 が発行する。直接置換不可: map-node-rename-merge-split.ts:376-384 が MAP_NODE_LIFECYCLE_IDENTITY_CHANGED_CODE を生で読み、identity変更とその他の失敗で異なる rename-merge-split エラーを生成する。提案は両ファイルを同時変更し、identity変更の識別を明示的な結果または局所的な WeakSet に移し、他の例外を従来どおり一般入力不正に変換すること。メッセージ文字列だけの比較は他の Error と衝突し得る。tests/unit/awop-08-08-c0-node-identity-state.test.ts:25-33 と rename-merge-split の対応ケースを更新する。
- 報告（未検証）: task-impact.ts: SHA256 3f995ad259ed8e7d88a5b8d305fbbcfa33fe87b4a275b7cf0f50f9ba22f5230f。:44-62 の3種類の固定メッセージと code・field を :168-172 が発行する。:353-366 の code 分岐は別系統 MapConstraintError を読み、この系統の version conflict または input invalid に変換する。直接置換候補、最終確認待ち。ID・path・symbol・状態値をメッセージに含めないことを維持し、tests/unit/awop-08-06-task-impact-stages.test.ts:61-65 の guard・code 検査を安全なメッセージと拒否条件へ更新する。
- 報告（未検証）: task-impact-workflow.ts: SHA256 3350c61cda7f6eaeea44eed1bffdbbaa35fa0ea9678e1bc1ad6870ea55c33767。:42-60 の6種類の固定メッセージと code を :91-92 が発行する。:167-185 の switch はこの系統ではなく repository error の code を読み、stale・state・integration 等を変換し、未知の例外は再throwする。直接置換候補、最終確認待ち。このrepository errorの識別と変換を残し、tests/unit/awop-08-06-verified-impact-workflow.test.ts:252-255 および tests/integration/awop-08-06-verified-impact-workflow.test.ts の guard・code 検査を更新し、stale拒否と永続状態を維持する。
- 報告（未検証）: baseline-map-draft.ts: SHA256 57c5d18fc78f2d35d3c7d1590cb467e2069a40a53335d9c8b0a0322705d74416。:36-47 の単一固定メッセージ、固定 code、field を :89 が発行する。直接置換候補、最終確認待ち。baseline-draft-lifecycle.ts:182-186 は全例外を lifecycle input invalid に変換し、src/app/api/projects/[projectId]/baseline-drafts/route-shared.ts:395-399 も解析例外を捕捉する。route-shared.ts:618-644 は汎用 code 読取で lifecycle code をHTTP応答に変換するため、上記変換は維持する。tests/unit/awop-08-04-initial-baseline-server-contract.test.ts と tests/unit/awop-04-13-initial-impact-baseline.test.ts の guard 検査を更新し、入力値やローカルpathを露出しないことを残す。
- 報告（未検証）: incremental-consistency.ts: SHA256 ce59fcc72e6b613d3249c2a9726d370cc7f57238482fb4a8788456180a4841ad。:56-83 の8種類の固定メッセージと code・field を :177-178 が発行する。直接置換候補だが、apply経路およびDB境界の追跡が未完了。tests/integration/awop-08-07-c1-baseline-apply.test.ts:291-304 の guard 検査を拒否理由とDB状態の検査へ更新し、既存の不一致・retry・Baseline非更新の安全網を維持する。map-change-set-apply-repository.ts:440-452 の汎用 code 読取は Prisma の P2002/P2034 のみを競合へ変換するが、対象エラーがこの境界に到達する全経路は未確認。
- 報告（未検証）: change-set-draft.ts: SHA256 45f836556284bd7b486ce322347134f195e46218c7288b494f4588d84172080e。:39-54 の2種類の固定メッセージと code・field を :174-178 が発行する。直接置換候補、最終確認待ち。tests/unit/awop-08-03-change-set-draft.test.ts:215-218 は result invalid の code と入力pathの非露出を検査するため、code assertionを対応する固定メッセージへ置き換えて非露出の検査は残す。
- 報告（未検証）: 共通テスト変更案: tests/unit/awop-08-03-change-set-draft.test.ts:225-270 の家族一覧から対象8系統の factory・guard・WeakSet発行元識別・独自name・code・fieldを固定する検査を外す。ただし他の error family の検査は維持し、各対象の実入力による拒否、安全なメッセージ、呼出回数や状態を個別の既存ケースで確認する。公開error API互換性の変更は依頼で承認済みだが、それは本番の分岐や応答の喪失を許可するものではない。
- 報告（未検証）: 要件上の根拠: requirements/08-maps.md:100-114 はRemote統合と検証済み変更の一致、差異時のBaseline非更新を要求し、:140-146 は初期解析のDraft化、権限、途中失敗時の停止と監査を要求する。requirements/12-acceptance-scenarios.md:101-117 は初期Draft確定とRemote統合後の増分更新を定める。失敗の型だけを変更しても、拒否、transaction、監査、応答、機密性は保持する必要がある。
- 報告（未検証）: 未解決: production compositionを含む全呼出元、間接的な catch と generic normalization、code・field・name・identity の全消費、関連テストと要件の網羅的照合は完了していない。したがって7候補を一括して実装可能とは判定できない。正式Ticket・ADRは契約のread scope外であり未確認。

## Follow-up

- 7候補それぞれの生成地点から production composition、汎用 catch・正規化、HTTP応答またはDB transaction までの到達経路を完了し、code・field・name・identity の消費を確認する。
- lifecycle と rename-merge-split を一組として識別方法を決め、変更後は対象unit test、該当integration test、型検査、lintと差分確認を実施する。必須DB検証のskipを成功と扱わない。
