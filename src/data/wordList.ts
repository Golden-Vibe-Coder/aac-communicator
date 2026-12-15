/**
 * Base word list for keyboard completion, roughly in order of frequency in everyday
 * conversational English (hand-curated from general spoken-English frequency knowledge;
 * not copied from a licensed corpus). Rank is used as a weak prior that the user's own
 * learned vocabulary quickly overrides.
 */
const RAW = `
I you the a to and it is that of what in me my not be do have no yes we he she they this
can was are on for with your just so but like know get go want need help please thank thanks
okay ok don't i'm it's can't that's there here now right good well how why where when who which
all some more one two three out up down about will would could should did done going come think
say said see look make take give put tell ask feel try let call talk mean work home time day
today tomorrow yesterday night morning later again still really very much many too also back
over off then than them him her his our their us its an or if as at by from into just only
because maybe sorry hello hi bye goodbye love need hurt pain water food eat drink sleep tired
hungry thirsty bathroom bed chair sit stand walk wait stop start finish open close turn move
change help nurse doctor family friend wife husband mom dad son daughter brother sister baby
phone tv music book read watch listen hear see glasses light door window cold hot warm cool
happy sad angry scared worried bored excited calm confused better worse sick fine great nice bad
little big small long short slow fast loud quiet different same new old first last next other
something nothing anything everything someone anyone everyone nobody always never sometimes
often soon already yet before after during while until since around through again
coffee tea juice milk soup bread chicken pasta fruit apple banana breakfast lunch dinner snack
dessert ice medicine pill head eyes ears nose mouth teeth throat neck chest heart stomach arm
hand leg foot back skin left right breath breathe breathing dizzy nauseous itchy sore numb
outside inside kitchen bedroom room house car store hospital church school park restaurant
week month year hour hours minute minutes second weekend monday tuesday wednesday thursday
friday saturday sunday january february march april may june july august september october
november december birthday christmas holiday weather rain sunny snow
remember forgot forget understand believe hope wish guess wonder decide choose prefer
went got made took gave came saw knew thought told asked felt tried called worked
am were been being has had does doing having getting making taking coming looking feeling
saying talking working waiting trying sitting playing watching reading eating drinking sleeping
lot bit kind sort way thing things stuff place part side end point idea question problem answer
money pay buy cost card bill price cheap expensive free
game play win lose team score movie show news story picture photo video song
dog cat pet bird
clean dirty wet dry soft hard easy difficult heavy light dark bright full empty early late
ready sure true wrong important favorite funny beautiful pretty cute lovely wonderful awesome
terrible awful hard comfortable uncomfortable private
yes yeah nope sure absolutely definitely probably exactly
whatever anyway actually honestly seriously basically though although however
mine yours his hers ours theirs myself yourself himself herself ourselves themselves
these those such each every both either neither few several enough most least
use used using need needed needs want wanted wants like liked likes love loved loves
hurts hurting ache aches fever cough cold flu allergy allergic
shower bath wash teeth brush shave dress clothes shoes socks shirt pants coat jacket hat
blanket pillow sheet towel tissue charger remote tablet computer email message text
appointment therapy therapist visit visitor visitors friends neighbor church pastor
please thank you welcome excuse pardon congratulations cheers
`;

export const BASE_WORDS: string[] = Array.from(
  new Set(
    RAW.split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean)
      .map((w) => (w === 'i' ? 'I' : w)),
  ),
);
