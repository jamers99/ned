import { describe, expect, it } from 'vitest';
import { noteSuggestions } from './notes.ts';

const notes = ['Tylenol 2.5ml', 'Kennedy medicine', 'tylenol 2.5ml', 'Fussy after bath', 'Kennedy medicine 5ml'];

describe('noteSuggestions', () => {
  it('offers the most recent notes, once each, before anything is typed', () => {
    expect(noteSuggestions(notes, '')).toEqual(['Tylenol 2.5ml', 'Kennedy medicine', 'Fussy after bath']);
  });

  it('puts notes starting with what is typed before ones containing it', () => {
    expect(noteSuggestions(notes, 'ken')).toEqual(['Kennedy medicine', 'Kennedy medicine 5ml']);
    expect(noteSuggestions(notes, 'ba')).toEqual(['Fussy after bath']);
    expect(noteSuggestions(['A bath', 'Bath'], 'ba')).toEqual(['Bath', 'A bath']);
  });

  it('leaves out what is already typed', () => {
    expect(noteSuggestions(notes, 'kennedy medicine')).toEqual(['Kennedy medicine 5ml']);
  });
});
