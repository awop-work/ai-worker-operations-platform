# AWOP-10-35 全体残件・検証状況

元のCI改善計画に加え、追加依頼のクラス・constructor模倣・複雑な条件分岐の全体整理を継続している。全体は未完了で、正確な完了率は未算出。局所テストの成功件数やWorker報告件数を全体の進捗率にはしていない。

## 構文候補の再集計

同じTypeScript AST抽出を2026-10-24 04:28 UTCと2026-10-25 00:58 UTCで比較した。候補には意図的な公開契約・検証用コードが含まれ得るため、件数は修正必要件数や未解決不具合数を意味しない。機械的に全件を書き換えない。

| Repository | 候補ファイル：前回→今回 | 今回のclass宣言 | 今回のprototype操作候補 | 今回のError constructor helper呼出 |
|---|---:|---:|---:|---:|
| Control Plane | 325→311 | 0 | 1106 | 60 |
| Runner | 30→30 | 66 | 0 | 0 |
| Web | 6→1 | 1 | 0 | 0 |
| Protocol | 14→14 | 12 | 4 | 0 |
| Spec | 3→0 | 0 | 0 | 0 |

Control Planeの311候補ファイルはSource238・Test73。class構文が0でもconstructor／prototype模倣の整理は大きく残る。Webの残るclassはブラウザ検証用CDP接続。RunnerにはFixtureと配布用Toolingも含まれる。Protocolは公開契約との整合を保って判断する必要がある。複雑な状態判定の未対応箇所も別に残っており、この表だけを分母に全体の割合は計算できない。

## 適用済みの直近変更

Session認証Error3種・Pairing Codeストア・テスト後始末6箇所は適用済み。Rootは実差分、元のアサーション、初期化／処理順と現在のSourceとの対応を確認した。後始末は同じfixture Project条件でAutomationSettingsを親Projectより先に削除し、元の検証条件を保持した。

Source manifest `6fc841836949f438766b9da3c3444e9408dccca6c4c5f507de06a3738e635e89`の1295ファイルと9実行Logのhash・件数をRootが照合した。専用DBの対象38件は37 pass・1 fail・skip0。Supervisor12・reservation3・outbox1、Session/OAuth5、Pairing store5・codes1・Runner authentication1・removal5は成功。所有する9コンテナの削除も確認した。

外部キー制約による6件の失敗は解消。Finalizer復旧では後始末の失敗が消えた後、先に隠れていたResult保存の失敗が確認された。Finalizer全体やControl Plane全体を成功とはしていない。Session・Pairing・後始末の報告評価には閾値未満の項目が残り、正式受入は保留。

## 残るDB失敗の整理

読み取り専用レビュー`8ce6f934`をRootが受け入れた。以前のpartial報告は履歴として保持し、Rootが不足していた実行記録の場所とSource／失敗記録の対応を補った。レビュー完了は修正完了や機能受入を意味しない。

7件の動作上の失敗は次の4原因に分かれる。

1. DONE条件テスト2件が、確定済みPhase1 Map同期例外と矛盾する。
2. stale／duplicate／Finalizerの3件が、CommandをSENTにしていないままResultを保存する。
3. C1の自動Artifact正常系1件が、許可されない添付種別を送っている。
4. Taskless baseline確認1件で、元のEvidenceとUNCHANGED_COPYが二重に投影され、参照が3件から6件になる。

最初の3原因は既存テスト4ファイルに限定した修正案を一時copyで検証した。Source manifest `4016337eb2fd5e62f234a3c68d195f395c94632b524cdf732d38f635c6881d64`でDONE4・Result/Finalizer9・C1正常系1・既存C3添付拒否1の計15件が成功し、fail／skipは0。実際のoutbox claimでSENTを確認することでResult失敗が解消することも確認した。専用4コンテナは削除済み。

この15件は修正案の実DB確認であり、4つの製品Repository内テストファイルへはまだ未適用。Sourceの配布情報や正式受入をこの結果で完了とはしない。適用後の実差分と現在の依存との対応を確認する必要がある。

4番目はMap読取ownerと既存テストの2ファイルに絞った修正契約を登録した。確認済みEvidenceの保存copyは残し、正しいUNCHANGED_COPYの系譜を検証して元の参照を一度だけ返す。Project／Repository／Version／digest／generation／ownership、元のedge参照、独立した別Evidenceを保つ。実装とTaskless・baseline persistence／repairの実DB確認は未完了。

## 継続作業

上記4原因の修正を適用・検証した後も、表にあるconstructor模倣、残存class、複雑な状態判定、各Repositoryの最終統合確認が残る。全体は完了間近ではない。Jevの閾値変更・強制受入・同じ根拠での評価反復は行っていない。Commit・Push・公開・Deployも実施していない。
