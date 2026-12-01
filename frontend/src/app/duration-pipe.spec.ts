import { DurationPipe } from './duration-pipe';

describe('DurationPipe', () => {
  const pipe = new DurationPipe();

  it('should format seconds as minutes and seconds', () => {
    expect(pipe.transform(0)).toBe('0:00');
    expect(pipe.transform(65)).toBe('1:05');
    expect(pipe.transform(600)).toBe('10:00');
  });

  it('should show zero without a duration', () => {
    expect(pipe.transform(null)).toBe('0:00');
  });
});
